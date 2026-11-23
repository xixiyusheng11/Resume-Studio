/**
 * 极简 CDP 客户端：用本机 Chrome 无头模式做真实运行时验证（布局、交互、截图）。
 * 用法：node scripts/cdp.mjs <脚本文件>
 */
import { spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

/** 截图与下载产物的默认目录（可用 SHOT_DIR 覆盖），随脚本位置解析，不写死机器路径 */
export const SHOT_DIR = process.env.SHOT_DIR || fileURLToPath(new URL('../.shots', import.meta.url))

const CHROME =
  process.env.CHROME_PATH ||
  'C:/Program Files/Google/Chrome/Application/chrome.exe'

/** 端口被上一轮残留的 Chrome 占着时，连上去会拿到一个正在退出的浏览器：eval/截图全部挂死。
 *  启动前先确认端口空闲，被占就顺延，保证每轮验证都连到自己新起的浏览器。 */
async function portFree(port) {
  try {
    await fetch(`http://127.0.0.1:${port}/json/version`, { signal: AbortSignal.timeout(400) })
    return false
  } catch {
    return true
  }
}

export async function launch({ port = 9333, width = 1600, height = 1000, mobile = false, deviceScaleFactor = 1 } = {}) {
  let debugPort = port
  for (let i = 0; i < 24 && !(await portFree(debugPort)); i++) debugPort++
  const profile = mkdtempSync(join(tmpdir(), 'rs-verify-'))
  const args = [
    `--remote-debugging-port=${debugPort}`,
    `--user-data-dir=${profile}`,
    `--window-size=${width},${height}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
    '--disable-backgrounding-occluded-windows',
    // Windows 的「原生窗口遮挡计算」会把无人值守的窗口判为遮挡并停帧，截图随之挂死
    '--disable-features=CalculateNativeWinOcclusion',
    '--disable-gpu',
    '--disable-dev-shm-usage',
    '--allow-file-access-from-files',
    '--force-device-scale-factor=1',
    '--hide-scrollbars=false',
    'about:blank'
  ]
  const child = spawn(CHROME, args, { stdio: 'ignore', detached: false })
  // 脚本异常退出时也把浏览器带走，不留残留进程占用端口与内存
  process.once('exit', () => killTree(child))
  let target = null
  for (let i = 0; i < 60; i++) {
    await sleep(250)
    try {
      const res = await fetch(`http://127.0.0.1:${debugPort}/json/list`, { signal: AbortSignal.timeout(1500) })
      const list = await res.json()
      target = list.find((t) => t.type === 'page')
      if (target) break
    } catch {
      /* 还没起来 */
    }
  }
  if (!target) throw new Error('Chrome 调试端口未就绪')
  const client = await connect(target.webSocketDebuggerUrl)
  client.child = child
  client.port = debugPort
  await client.send('Page.enable')
  await client.send('Runtime.enable')
  await client.send('Log.enable')
  await client.send('Network.enable')
  client.console = []
  client.errors = []
  client.requests = []
  client.on('Runtime.consoleAPICalled', (p) => {
    const text = (p.args || []).map((a) => a.value ?? a.description ?? a.type).join(' ')
    client.console.push({ type: p.type, text })
    if (p.type === 'error') client.errors.push(text)
  })
  client.on('Runtime.exceptionThrown', (p) => {
    const d = p.exceptionDetails
    client.errors.push(d.exception?.description || d.text)
  })
  client.on('Log.entryAdded', (p) => {
    if (p.entry.level === 'error') client.errors.push(`${p.entry.source}: ${p.entry.text}`)
  })
  client.on('Network.loadingFailed', (p) => {
    client.requests.push({ id: p.requestId, error: p.errorText })
  })
  client.on('Network.responseReceived', (p) => {
    if (p.response.status >= 400) client.requests.push({ url: p.response.url, status: p.response.status })
  })
  await client.send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor,
    mobile
  })
  if (mobile) {
    await client.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 2 })
  }
  // headless 默认可能偏好减少动效，过渡动画不跑完会让 el-dialog 卡在 is-closing
  await client.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] })
  return client
}

/** Windows 上只 kill 主进程会留下渲染/GPU 子进程；整棵树一起结束，避免残留浏览器拖慢下一轮 */
function killTree(child) {
  const pid = child?.pid
  if (!pid) return
  try {
    spawn('taskkill', ['/F', '/T', '/PID', String(pid)], { stdio: 'ignore' })
  } catch {
    try {
      child.kill()
    } catch {
      /* ignore */
    }
  }
}

export function connect(url) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url)
    let seq = 0
    const pending = new Map()
    const listeners = new Map()
    const client = {
      send(method, params = {}) {
        const id = ++seq
        return new Promise((res, rej) => {
          /* 看门狗：浏览器意外退出时 CDP 命令永远不返回，会让脚本以「unsettled await」挂死。
             超时后明确报错，验证脚本才能继续跑完并给出失败项。 */
          const timer = setTimeout(() => {
            pending.delete(id)
            rej(new Error(`CDP 命令超时：${method}`))
          }, Number(process.env.CDP_WATCHDOG_MS || 90000))
          pending.set(id, {
            res: (v) => { clearTimeout(timer); res(v) },
            rej: (e) => { clearTimeout(timer); rej(e) }
          })
          ws.send(JSON.stringify({ id, method, params }))
        })
      },
      on(event, fn) {
        if (!listeners.has(event)) listeners.set(event, [])
        listeners.get(event).push(fn)
      },
      async eval(expression, { awaitPromise = false } = {}) {
        const r = await client.send('Runtime.evaluate', {
          expression,
          returnByValue: true,
          awaitPromise,
          userGesture: true
        })
        if (r.exceptionDetails) {
          throw new Error('页面脚本异常：' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text))
        }
        return r.result?.value
      },
      async goto(url, settle = 1200) {
        const loaded = new Promise((res) => {
          const h = (p) => {
            if (p.name === 'load' || p.name === 'DOMContentLoaded') {
              /* 继续等稳定 */
            }
          }
          client.on('Page.loadEventFired', h)
          setTimeout(res, 8000)
        })
        await client.send('Page.navigate', { url })
        await loaded
        await sleep(settle)
      },
      async shot(file, { full = false } = {}) {
        const params = { format: 'png', captureBeyondViewport: full }
        if (full) {
          const m = await client.send('Page.getLayoutMetrics')
          const cs = m.cssContentSize || m.contentSize
          params.clip = { x: 0, y: 0, width: Math.ceil(cs.width), height: Math.ceil(cs.height), scale: 1 }
        }
        /* headless 首帧合成可能迟迟不返回，导致页面加载后的第一次 captureScreenshot 卡住；
           短超时后重发一次即可拿到图像，避免整套验证被单次截图停顿拖死。 */
        const softMs = Number(process.env.SHOT_SOFT_TIMEOUT_MS || 15000)
        let r
        try {
          r = await withTimeout(client.send('Page.captureScreenshot', params), softMs, 'captureScreenshot')
        } catch (err) {
          await sleep(400)
          r = await client.send('Page.captureScreenshot', params)
          console.warn(`[cdp] 截图重试才成功（${err.message}）`)
        }
        mkdirSync(dirname(file), { recursive: true })
        writeFileSync(file, Buffer.from(r.data, 'base64'))
        return file
      },
      async click(selector, { nth = 0 } = {}) {
        const box = await client.eval(`(() => {
          const els = document.querySelectorAll(${JSON.stringify(selector)});
          const el = els[${nth}];
          if (!el) return null;
          el.scrollIntoView({ block: 'center', inline: 'center' });
          const r = el.getBoundingClientRect();
          return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height };
        })()`)
        if (!box) throw new Error(`找不到元素 ${selector}[${nth}]`)
        await sleep(120)
        const b2 = await client.eval(`(() => { const el = document.querySelectorAll(${JSON.stringify(selector)})[${nth}]; const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`)
        await client.mouse('mousePressed', b2.x, b2.y, 1)
        await client.mouse('mouseReleased', b2.x, b2.y, 1)
        await sleep(220)
        return b2
      },
      async mouse(type, x, y, clickCount = 0, buttons = type === 'mousePressed' ? 1 : 0) {
        await client.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons, clickCount })
      },
      async drag(fromSel, toSel) {
        const a = await client.eval(`(() => { const el = document.querySelector(${JSON.stringify(fromSel)}); el.scrollIntoView({block:'center'}); const r = el.getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2}; })()`)
        await sleep(150)
        const b = await client.eval(`(() => { const el = document.querySelector(${JSON.stringify(toSel)}); const r = el.getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2}; })()`)
        await client.mouse('mousePressed', a.x, a.y, 1)
        for (let i = 1; i <= 8; i++) {
          await client.mouse('mouseMoved', a.x + ((b.x - a.x) * i) / 8, a.y + ((b.y - a.y) * i) / 8, 0, 1)
          await sleep(30)
        }
        await client.mouse('mouseReleased', b.x, b.y, 1)
        await sleep(300)
      },
      async key(key, { code, windowsVirtualKeyCode, modifiers = 0, text } = {}) {
        const base = { key, code: code || key, windowsVirtualKeyCode: windowsVirtualKeyCode || 0, modifiers }
        await client.send('Input.dispatchKeyEvent', { type: text ? 'keyDown' : 'rawKeyDown', ...base, text })
        await client.send('Input.dispatchKeyEvent', { type: 'keyUp', ...base })
        await sleep(200)
      },
      async type(text) {
        for (const ch of text) {
          await client.send('Input.dispatchKeyEvent', { type: 'keyDown', text: ch, key: ch, code: '', windowsVirtualKeyCode: ch.charCodeAt(0) })
          await client.send('Input.dispatchKeyEvent', { type: 'keyUp', key: ch, code: '', windowsVirtualKeyCode: ch.charCodeAt(0) })
        }
        await sleep(200)
      },
      close() {
        try {
          ws.close()
        } catch {
          /* ignore */
        }
        killTree(client.child)
      }
    }
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data)
      if (msg.id && pending.has(msg.id)) {
        const { res, rej } = pending.get(msg.id)
        pending.delete(msg.id)
        if (msg.error) rej(new Error(`${msg.error.message} (${msg.error.data ?? ''})`))
        else res(msg.result)
      } else if (msg.method) {
        for (const fn of listeners.get(msg.method) || []) fn(msg.params)
      }
    })
    ws.addEventListener('open', () => resolve(client))
    ws.addEventListener('error', (e) => reject(new Error('WebSocket 连接失败 ' + (e.message || ''))))
  })
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

/** 给单条 Promise 加时限：截图这类「锦上添花」的步骤偶发停帧时，不让整条验证链陪葬 */
export function withTimeout(promise, ms, label = '操作') {
  let fire
  const timer = new Promise((_, rej) => {
    fire = rej
  })
  const t = setTimeout(() => fire(new Error(`${label}超时（${ms}ms）`)), ms)
  promise.then(
    () => clearTimeout(t),
    () => clearTimeout(t)
  )
  // 竞速输掉的那一方稍后若再 reject，不能变成 unhandledRejection
  promise.catch(() => {})
  return Promise.race([promise, timer])
}

export function report(name, value) {
  console.log(`\n=== ${name} ===`)
  console.log(typeof value === 'string' ? value : JSON.stringify(value, null, 2))
}
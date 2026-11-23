/** 采集使用说明书配图：真实界面截图（桌面 + 移动），JPEG 控制体积 */
import { launch, sleep, withTimeout, report, SHOT_DIR } from './cdp.mjs'
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const URL = process.env.APP_URL || 'http://localhost:4173/'
const OUT = join(SHOT_DIR, '..', 'docs', 'img')
mkdirSync(OUT, { recursive: true })

/** headless 偶发停帧：截图超时后重试一次，仍失败则跳过该图，不让整轮陪葬 */
async function save(client, name, params) {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const r = await withTimeout(client.send('Page.captureScreenshot', { format: 'jpeg', quality: 78, ...params }), 25000, '截图')
      writeFileSync(join(OUT, `${name}.jpg`), Buffer.from(r.data, 'base64'))
      console.log('[shot]', name)
      return true
    } catch (e) {
      console.log(`[warn] ${name} 第 ${attempt + 1} 次截图失败：${e.message}`)
      await sleep(800)
    }
  }
  return false
}
const full = (client, name) => save(client, name, {})
async function region(client, name, sel) {
  const r = await client.eval(`(() => { const el = document.querySelector('${sel}'); if (!el) return null; const b = el.getBoundingClientRect(); return { x: b.x, y: b.y, width: b.width, height: b.height }; })()`)
  if (!r) throw new Error('missing ' + sel)
  await save(client, name, { clip: { x: Math.max(0, r.x), y: Math.max(0, r.y), width: Math.min(r.width, 1600), height: Math.min(r.height, 1000), scale: 1 } })
}
const tab = (c, t) => c.eval(`(() => { [...document.querySelectorAll('.editor-tabs .el-tabs__item')].find(x => x.innerText.trim() === '${t}').click(); return true })()`)
/** 只滚当前可见的滚动容器：隐藏标签页的同名节点排在 DOM 前面 */
const scrollVisible = (c, expr) => c.eval(`(() => { const s = [...document.querySelectorAll('.editor-column .work-scroll')].find(el => el.clientHeight > 0); ${expr}; return true })()`)
const railScroll = (c, expr) => c.eval(`(() => { const s = document.querySelector('.rail-scroll'); ${expr}; return true })()`)

const c = await launch({ width: 1600, height: 1000 })
process.on('unhandledRejection', (e) => {
  console.error('[fatal]', e)
  process.exit(1)
})
await c.goto(URL, 1600)
await c.eval(`window.__store = document.querySelector('#app').__vue_app__.config.globalProperties.$pinia._s.get('resume'); window.__store.loadSample('backend'); true`)
await sleep(900)

await full(c, 'fig01-overview')
await region(c, 'fig02-basic', '.editor-column')

await tab(c, '职业与技能')
await sleep(400)
await region(c, 'fig03-career', '.editor-column')
await c.eval(`(() => { const b = [...document.querySelectorAll('.editor-column button')].find(x => x.innerText.trim() === '生成技能描述'); b && b.click(); return true })()`)
await sleep(400)
await scrollVisible(c, `s.scrollTop = s.scrollHeight`)
await sleep(300)
await region(c, 'fig04-tech', '.editor-column')

await tab(c, '经历内容')
await sleep(400)
await region(c, 'fig05-experience', '.editor-column')

await tab(c, '技能与总结')
await sleep(400)
await region(c, 'fig06-skill', '.editor-column')

await tab(c, '模块管理')
await sleep(400)
await region(c, 'fig07-sections', '.editor-column')

await railScroll(c, `s.scrollTop = 0`)
await sleep(300)
await region(c, 'fig08-templates', '.design-rail')
await railScroll(c, `s.querySelectorAll('.rail-group')[2].scrollIntoView({ block: 'start' })`)
await sleep(300)
await region(c, 'fig09-controls', '.design-rail')
await railScroll(c, `s.scrollTop = s.scrollHeight`)
await sleep(300)
await region(c, 'fig10-styles', '.design-rail')

await c.eval(`(() => { [...document.querySelectorAll('.preview-toolbar .el-segmented__item')].find(b => b.innerText.includes('MD 源码')).click(); return true })()`)
await sleep(500)
await region(c, 'fig11-mdsource', '.preview-column')
await c.eval(`(() => { [...document.querySelectorAll('.preview-toolbar .el-segmented__item')].find(b => b.innerText.includes('简历预览')).click(); return true })()`)
await sleep(400)
await region(c, 'fig12-preview', '.preview-column')

await c.eval(`(() => { [...document.querySelectorAll('.app-header button')].find(b => b.innerText.trim() === 'DOCX').click(); return true })()`)
await sleep(700)
await full(c, 'fig13-confirm')
await c.eval(`(() => { const b = [...document.querySelectorAll('.export-confirm button')].find(x => x.innerText.trim() === '取消'); b && b.click(); return true })()`)
await sleep(500)

await tab(c, '模块管理')
await sleep(400)
await c.eval(`(() => { const sw = [...document.querySelectorAll('.editor-column .el-switch')].find(el => el.clientHeight > 0); sw.click(); return true })()`)
await sleep(600)
await full(c, 'fig14-undo')
await c.eval(`(() => { const b = [...document.querySelectorAll('.undo-bar button')].find(x => x.innerText.trim() === '撤销'); b && b.click(); return true })()`)
await sleep(400)

await c.eval(`(() => { document.querySelector('.pane-toggle').click(); return true })()`)
await sleep(500)
await full(c, 'fig15-collapsed')
await c.eval(`(() => { document.querySelector('.editor-column .pane-strip').click(); return true })()`)
await sleep(400)

await c.eval(`(() => { document.querySelectorAll('.thumb-card')[3].querySelector('button[title="查看大图与说明"]').click(); return true })()`)
await sleep(800)
await full(c, 'fig16-drawer')
await c.eval(`(() => { const b = document.querySelector('.design-drawer .el-drawer__close-btn'); b && b.click(); return true })()`)
await sleep(600)
c.close()

/* 移动端 */
const m = await launch({ width: 390, height: 844, mobile: true, port: 9410 })
await m.goto(URL, 1600)
await m.eval(`window.__store = document.querySelector('#app').__vue_app__.config.globalProperties.$pinia._s.get('resume'); window.__store.loadSample('backend'); true`)
await sleep(900)
await full(m, 'fig17-mobile-top')
await m.eval(`document.querySelector('.preview-column').scrollIntoView({ block: 'start' }); true`)
await sleep(400)
await full(m, 'fig18-mobile-preview')
await m.eval(`document.querySelector('.design-rail').scrollIntoView({ block: 'start' }); true`)
await sleep(400)
await full(m, 'fig19-mobile-rail')
m.close()

report('配图清单', readdirSync(OUT))
process.exit(0)
import { launch, report, sleep, withTimeout, SHOT_DIR } from './cdp.mjs'
import { mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const URL = process.env.APP_URL || 'http://localhost:4173/'
const OUT = SHOT_DIR
const DL = join(OUT, 'downloads')
mkdirSync(DL, { recursive: true })
// 真删旧产物：留一个同名 0 字节文件会让 Chrome 改用别的文件名，下载断言就找不到目标
for (const f of readdirSync(DL)) rmSync(join(DL, f), { recursive: true, force: true })
const results = []
const ok = (name, pass, extra = '') => results.push({ name, pass: !!pass, extra })
const step = (s) => console.log(`[step] ${s}`)
/** 导出按钮点下去会立刻占用主线程做光栅化/打包，同步 click 会让这条 CDP eval 迟迟不返回。
 *  把点击丢到下一个宏任务，eval 先应答，重活在应答之后跑。 */
const deferClick = (expr) => c.eval(`(() => { setTimeout(() => { ${expr} }, 0); return true; })()`)
/** 导出确认对话框：等到「确认导出」按钮出现就点掉（点击同样丢到下一个宏任务，避免重活阻塞 eval） */
async function waitConfirm(ms = 8000) {
  const t0 = Date.now()
  while (Date.now() - t0 < ms) {
    const hit = await c.eval(`(() => { const b = [...document.querySelectorAll('.export-confirm button')].find(x => x.innerText.trim() === '确认导出'); if (!b) return false; setTimeout(() => b.click(), 0); return true })()`)
    if (hit) return true
    await sleep(200)
  }
  return false
}

const c = await launch({ width: 1600, height: 1000 })
process.on('unhandledRejection', (e) => {
  console.error('[fatal]', e)
  report('导出验证结果（中断前）', results)
  report('失败项', results.filter((r) => !r.pass))
  report('控制台错误', c.errors)
  process.exit(1)
})
await c.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: DL, eventsEnabled: true })
const downloads = []
const t0 = Date.now()
c.on('Browser.downloadWillBegin', (p) => downloads.push({ name: p.suggestedFilename, guid: p.guid, at: Date.now() - t0, done: false }))
c.on('Browser.downloadProgress', (p) => {
  if (p.state === 'completed') {
    const hit = downloads.find((d) => d.guid === p.guid) || downloads.find((d) => !d.done)
    if (hit) {
      hit.done = true
      hit.ms = Date.now() - t0
    }
  }
})
await c.goto(URL, 1600)
await c.eval(`window.__store = document.querySelector('#app').__vue_app__.config.globalProperties.$pinia._s.get('resume'); true`)
const j = (expr) => c.eval(`JSON.stringify(${expr})`).then((s) => JSON.parse(s))

async function waitFile(pred, ms = 20000) {
  const t0 = Date.now()
  while (Date.now() - t0 < ms) {
    const hit = readdirSync(DL).find((f) => !f.endsWith('.crdownload') && statSync(join(DL, f)).size > 0 && pred(f))
    if (hit) return join(DL, hit)
    await sleep(300)
  }
  return null
}
const waitDownload = (prefix, ms) => waitFile((f) => f.startsWith(prefix), ms)

/* 预览与离屏导出节点文本一致 */
const parity = await j(`({ a: document.querySelector('.preview-stage .rp-sheet').innerText, b: document.querySelector('.export-stage .rp-sheet').innerText })`)
ok('预览与导出节点文本一致', parity.a === parity.b && parity.a.length > 500, `${parity.a.length}/${parity.b.length}`)

/* 先做一点个性化并保存样式，让导出文件带上真实用户状态 */
await c.click('.design-rail .swatch', { nth: 4 })
await c.eval(`(() => { const el = [...document.querySelectorAll('.design-rail input')].find(i => i.placeholder === '样式名称'); el.scrollIntoView({ block: 'center' }); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(el, '投递版'); el.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`)
await sleep(200)
await c.eval(`(() => { [...document.querySelectorAll('.design-rail button')].find(b => b.innerText.trim() === '保存').click(); return true; })()`)
await sleep(500)
const seeded = await j(`({ count: window.__store.personalizationCount, presets: window.__store.data.meta.presets.length })`)
ok('导出前已有个性化与我的样式', seeded.count > 0 && seeded.presets === 1, JSON.stringify(seeded))

/* DOCX */
step('DOCX')
await deferClick(`[...document.querySelectorAll('.app-header button')].find(b => b.innerText.trim() === 'DOCX').click()`)
ok('DOCX 导出经过确认对话框', await waitConfirm())
const docxPath = await waitFile((f) => f.endsWith('.docx'), 25000)
ok('DOCX 下载成功', !!docxPath, docxPath || '')
if (docxPath) {
  const buf = readFileSync(docxPath)
  ok('DOCX 是合法 zip', buf[0] === 0x50 && buf[1] === 0x4b, `${buf.length} bytes`)
}

/* Markdown */
step('Markdown')
await deferClick(`[...document.querySelectorAll('.app-header button')].find(b => b.innerText.trim() === 'Markdown').click()`)
await waitConfirm()
const mdPath = await waitFile((f) => f.endsWith('.md'), 15000)
ok('Markdown 下载成功', !!mdPath, mdPath || '')
if (mdPath) {
  const text = readFileSync(mdPath, 'utf8')
  ok('Markdown 含章节与自定义模块', text.includes('# 林知远') && text.includes('## 专业技能') && text.includes('证书与资质') && text.includes('软件设计师'), `${text.length} 字符`)
}

/* MD 源码直接编辑 -> 回写简历 */
step('MD 源码编辑回写')
await c.eval(`(() => { [...document.querySelectorAll('.preview-toolbar .el-segmented__item')].find(b => b.innerText.includes('MD 源码')).click(); return true })()`)
await sleep(400)
await c.eval(`(() => { const ta = document.querySelector('.md-source-editor'); const set = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set; set.call(ta, ta.value.replace(/^# .*$/m, '# 源码改名')); ta.dispatchEvent(new Event('input', { bubbles: true })); return true })()`)
await sleep(300)
await c.eval(`(() => { [...document.querySelectorAll('button')].find(b => b.innerText.trim() === '应用更改到简历').click(); return true })()`)
await sleep(500)
const mdApplied = await j(`({ name: window.__store.data.basic.name, sheet: document.querySelector('.export-stage .rp-sheet').innerText.includes('源码改名') })`)
ok('MD 源码修改回写简历', mdApplied.name === '源码改名' && mdApplied.sheet, JSON.stringify(mdApplied))
await c.eval(`window.__store.undo(); true`)
await sleep(300)
await c.eval(`(() => { [...document.querySelectorAll('.preview-toolbar .el-segmented__item')].find(b => b.innerText.includes('简历预览')).click(); return true })()`)
await sleep(300)

/* 纯文本 */
step('纯文本')
await deferClick(`[...document.querySelectorAll('.app-header button')].find(b => b.innerText.trim() === '纯文本').click()`)
await waitConfirm()
const txtPath = await waitFile((f) => f.endsWith('.txt'), 15000)
ok('纯文本下载成功', !!txtPath && readFileSync(txtPath, 'utf8').includes('【专业技能】'), txtPath || '')

/* JSON 备份 */
step('JSON 备份')
await c.eval(`(() => { [...document.querySelectorAll('.app-header button')].find(b => b.innerText.trim().startsWith('更多')).click(); return true; })()`)
await sleep(400)
await deferClick(`[...document.querySelectorAll('.el-dropdown-menu__item')].find(b => b.innerText.includes('JSON 备份') && b.innerText.includes('导出')).click()`)
await waitConfirm()
const jsonPath = await waitFile((f) => f.endsWith('.json'), 15000)
ok('JSON 备份下载成功', !!jsonPath, jsonPath || '')
if (jsonPath) {
  const backup = JSON.parse(readFileSync(jsonPath, 'utf8'))
  ok('JSON 备份含个性化与我的样式', Object.keys(backup.meta.overrides || {}).length > 0 && backup.meta.presets.length === 1, JSON.stringify({ overrides: Object.keys(backup.meta.overrides || {}).length, presets: backup.meta.presets.length }))
}

/* 样式导出 / 导入 */
step('样式文件导出与回导入')
await deferClick(`[...document.querySelectorAll('.rail-actions button')].find(b => b.innerText.includes('导出样式')).click()`)
await waitConfirm()
await sleep(1200)
const styleFile = readdirSync(DL).filter((f) => f.endsWith('.json')).map((f) => ({ f, t: statSync(join(DL, f)).mtimeMs })).sort((a, b) => b.t - a.t)[0]?.f
let styleOk = false
if (styleFile) {
  const payload = JSON.parse(readFileSync(join(DL, styleFile), 'utf8'))
  styleOk = payload.kind === 'resume-studio-style' && !!payload.overrides
}
ok('样式文件导出', styleOk, styleFile || '')

// 导入样式：把文件塞进隐藏 input
const styleInputObj = await c.send('Runtime.evaluate', { expression: `document.querySelector('.design-rail input[type=file]')`, returnByValue: false })
await c.send('DOM.setFileInputFiles', { files: [join(DL, styleFile)], objectId: styleInputObj.result.objectId })
await sleep(800)
const afterStyleImport = await j(`({ presets: window.__store.data.meta.presets.map(p=>p.name), count: window.__store.personalizationCount })`)
ok('导入样式文件生效', afterStyleImport.presets.length >= 2 && afterStyleImport.count > 0, JSON.stringify(afterStyleImport))

/* 导入 JSON 备份（外部候选人） */
step('外部 JSON 导入')
const external = join(OUT, 'external.json')
writeFileSync(external, JSON.stringify({ basic: { name: '外部候选人', phone: '131-1111-2222', email: 'ext@example.com' }, meta: { templateId: 'product-manager' }, experiences: [{ id: 'x9', company: '外部公司', role: '工程师', startDate: '2020.01', endDate: '至今', bullets: ['负责外部系统建设'] }] }))
const jsonInputObj = await c.send('Runtime.evaluate', { expression: `document.querySelector('.app-header input[type=file]')`, returnByValue: false })
await c.send('DOM.setFileInputFiles', { files: [external], objectId: jsonInputObj.result.objectId })
await sleep(900)
const imported = await j(`({ name: window.__store.data.basic.name, id: window.__store.data.meta.designId, presets: window.__store.data.meta.presets.length, sheet: document.querySelector('.preview-stage .rp-sheet').innerText.includes('外部公司') })`)
ok('导入 JSON 覆盖草稿且保留我的样式', imported.name === '外部候选人' && imported.sheet && imported.presets >= 2, JSON.stringify(imported))
try {
  await withTimeout(c.shot(`${OUT}/after-import.png`), 20000, '导入后截图')
} catch (e) {
  console.log(`[warn] ${e.message}`)
}

/* 直接下载 PDF（html-to-image 光栅化 + jsPDF 切页）。
   必须放在打印检查之前：printToPDF / 打印媒体切换之后，headless 的 SVG 光栅化会静默失效。 */
step('图片型 PDF')
// 此时候选人已换成导入的外部简历（内容较短），页数以离屏节点实际高度推算，不写死 2 页
const expectPages = await j(`(() => { const el = document.querySelector('.export-stage .rp-sheet'); return Math.max(1, Math.ceil(el.scrollHeight / (el.offsetWidth * 297 / 210))); })()`)
await c.eval(`(() => { [...document.querySelectorAll('.app-header button')].find(b => b.innerText.trim().startsWith('导出 PDF')).click(); return true; })()`)
await sleep(400)
await deferClick(`[...document.querySelectorAll('.el-dropdown-menu__item')].find(b => b.innerText.includes('直接下载')).click()`)
await waitConfirm()
const pdfPath = await waitFile((f) => f.endsWith('.pdf'), 150000)
ok('图片型 PDF 下载成功', !!pdfPath, pdfPath || '')
if (pdfPath) {
  const buf = readFileSync(pdfPath)
  const head = buf.subarray(0, 5).toString()
  const s = buf.toString('latin1')
  const pages = (s.match(/\/Type\s*\/Page[^s]/g) || []).length
  const images = (s.match(/\/Subtype\s*\/Image/g) || []).length
  ok('PDF 头、页数与图像正确', head === '%PDF-' && pages === expectPages && images >= pages && buf.length > 20000, `${head} pages=${pages}/${expectPages} images=${images} ${buf.length} bytes`)
}

/* 浏览器打印路径放在最后：printToPDF 之后光栅化导出会失效，后面不再有需要渲染的步骤。
   换回 2 页示例，验证多页 A4 输出。 */
step('浏览器打印 A4')
await c.eval(`window.__store.loadSample('backend'); true`)
await sleep(800)
await c.send('Emulation.setEmulatedMedia', { media: 'print' })
await sleep(400)
const printVisible = await withTimeout(
  j(`(() => {
    const vis = (s) => { const el = document.querySelector(s); if (!el) return false; const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return cs.display !== 'none' && r.width > 0; };
    return { header: vis('.app-header'), editor: vis('.editor-column'), rail: vis('.design-rail'), toolbar: vis('.preview-toolbar'), sheet: vis('.preview-stage .rp-sheet'), undo: vis('.undo-bar'), guide: vis('.page-guide') };
  })()`),
  20000,
  '打印态 DOM 检查'
).catch((e) => {
  console.log(`[warn] ${e.message}`)
  return null
})
if (printVisible) {
  ok('打印态只留下纸张', !printVisible.header && !printVisible.editor && !printVisible.rail && !printVisible.toolbar && printVisible.sheet && !printVisible.guide, JSON.stringify(printVisible))
} else {
  ok('打印态只留下纸张', false, 'DOM 检查超时')
}
let printed = null
try {
  printed = await withTimeout(
    c.send('Page.printToPDF', { preferCSSPageSize: true, printBackground: true, transferMode: 'ReturnAsBase64' }),
    60000,
    'printToPDF'
  )
} catch (e) {
  console.log(`[warn] ${e.message}`)
}
if (printed) {
  writeFileSync(join(OUT, 'print.pdf'), Buffer.from(printed.data, 'base64'))
  const pbuf = readFileSync(join(OUT, 'print.pdf'))
  const ptxt = pbuf.toString('latin1')
  const ppages = (ptxt.match(/\/Type\s*\/Page[^s]/g) || []).length
  const mediaBox = ptxt.match(/\/MediaBox\s*\[([^\]]+)\]/)
  const mb = (mediaBox?.[1] || '').trim().split(/\s+/).map(Number)
  const isA4 = mb.length === 4 && Math.abs(mb[2] - 595.28) < 1.5 && Math.abs(mb[3] - 841.89) < 1.5
  ok('打印 PDF 为 A4 且多页', pbuf.subarray(0, 5).toString() === '%PDF-' && ppages >= 2 && isA4, `pages=${ppages} mediaBox=${mediaBox?.[1]}`)
} else {
  ok('打印 PDF 为 A4 且多页', false, 'printToPDF 超时')
}

report('导出验证结果', results)
const failed = results.filter((r) => !r.pass)
report('失败项', failed)
report('下载事件', downloads)
report('控制台错误', c.errors)
c.close()
process.exit(failed.length ? 1 : 0)
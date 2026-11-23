import { launch, report, sleep, withTimeout, SHOT_DIR } from './cdp.mjs'

const URL = process.env.APP_URL || 'http://localhost:4173/'
const OUT = SHOT_DIR
const results = []
const ok = (name, pass, extra = '') => results.push({ name, pass: !!pass, extra })
process.on('unhandledRejection', (e) => {
  console.error('[fatal]', e)
  report('移动/平板结果（中断前）', results)
  process.exit(1)
})

async function audit(width, height, tag, mobile) {
  const c = await launch({ port: 9460 + (mobile ? 1 : 0), width, height, mobile })
  await c.goto(URL, 1600)
  await c.eval(`window.__store = document.querySelector('#app').__vue_app__.config.globalProperties.$pinia._s.get('resume'); true`)
  /* 首次进入现在是空白草稿，测试需要示例内容来验证「切模板不丢内容」，主动载入 */
  await c.eval(`window.__store.loadSample(); true`)
  await sleep(500)
  const j = (expr) => c.eval(`JSON.stringify(${expr})`).then((s) => JSON.parse(s))
  /* headless 偶发停帧会让截图挂死；截图只是留档，不让它拖垮断言链 */
  const shot = (file, opts) => withTimeout(c.shot(file, opts), 20000, '截图').catch((e) => console.log(`[warn] ${e.message}`))

  const m = await j(`(() => {
    const de = document.documentElement;
    const wide = [...document.querySelectorAll('body *')].filter(el => { const r = el.getBoundingClientRect(); return r.width > 0 && (r.right > innerWidth + 2 || r.left < -2); }).slice(0, 12).map(el => el.className && String(el.className).slice(0, 40));
    const header = document.querySelector('.app-header').getBoundingClientRect();
    const vis = (s) => { const el = document.querySelector(s); if (!el) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).display !== 'none'; };
    return { scrollW: de.scrollWidth, innerW: innerWidth, wide, headerH: Math.round(header.height), editor: vis('.editor-column'), preview: vis('.preview-column'), rail: vis('.design-rail'), sheet: vis('.preview-stage .rp-sheet'), docx: [...document.querySelectorAll('.app-header button')].some(b => b.innerText.trim() === 'DOCX' && b.getBoundingClientRect().width > 0), txt: [...document.querySelectorAll('.app-header button')].some(b => b.innerText.trim() === '纯文本' && b.getBoundingClientRect().width > 0) };
  })()`)
  ok(`${tag} 无横向溢出`, m.scrollW <= m.innerW + 1, JSON.stringify({ scrollW: m.scrollW, innerW: m.innerW, wide: m.wide }))
  ok(`${tag} 三区域与纸张可见`, m.editor && m.preview && m.rail && m.sheet, JSON.stringify(m))
  ok(`${tag} 导出按钮可达`, m.docx, `headerH=${m.headerH} txt=${m.txt}`)
  await shot(`${OUT}/${tag}-top.png`)

  // 模板切换（触屏点按）
  const before = await j(`JSON.stringify([window.__store.data.basic, window.__store.data.experiences, window.__store.data.projects, window.__store.data.customSections])`)
  await c.eval(`document.querySelectorAll('.thumb-card')[6].scrollIntoView({ block: 'center' })`)
  await sleep(200)
  await c.click('.thumb-card', { nth: 6 })
  await sleep(300)
  const after = await j(`({ fp: JSON.stringify([window.__store.data.basic, window.__store.data.experiences, window.__store.data.projects, window.__store.data.customSections]), id: window.__store.data.meta.designId, sheet: (document.querySelector('.preview-stage .rp-sheet')||{}).innerText || '' })`)
  ok(`${tag} 点按模板不丢内容`, after.fp === before && after.sheet.includes('林知远'), after.id)

  // 滑杆键盘/点按调节
  await c.eval(`(() => { const ctl = [...document.querySelectorAll('.design-rail .ctl')].find(el => el.innerText.startsWith('正文字号')); ctl.scrollIntoView({ block: 'center' }); return true; })()`)
  await sleep(200)
  const fsBefore = await j(`window.__store.design.fontSize`)
  const sliderBox = await c.eval(`JSON.stringify((() => { const ctl = [...document.querySelectorAll('.design-rail .ctl')].find(el => el.innerText.startsWith('正文字号')); const r = ctl.querySelector('.el-slider__runway').getBoundingClientRect(); return { x: r.x + r.width * 0.8, y: r.y + r.height / 2 }; })())`)
  const sb = JSON.parse(sliderBox)
  await c.mouse('mousePressed', sb.x, sb.y, 1)
  await c.mouse('mouseReleased', sb.x, sb.y, 1)
  await sleep(300)
  const fsAfter = await j(`window.__store.design.fontSize`)
  ok(`${tag} 滑杆点按实时生效`, fsAfter !== fsBefore, `${fsBefore} -> ${fsAfter}`)
  await shot(`${OUT}/${tag}-rail.png`)

  // 预览区与缩放控件
  await c.eval(`document.querySelector('.preview-column').scrollIntoView({ block: 'start' })`)
  await sleep(250)
  await shot(`${OUT}/${tag}-preview.png`)
  const zoom = await j(`(() => { const btns = [...document.querySelectorAll('.preview-toolbar button')]; return btns.map(b => (b.title || b.innerText).trim()).filter(Boolean); })()`)
  ok(`${tag} 预览工具条控件`, zoom.length >= 3, JSON.stringify(zoom))

  // 抽屉
  await c.eval(`document.querySelectorAll('.thumb-card')[2].scrollIntoView({ block: 'center' })`)
  await sleep(150)
  await c.eval(`document.querySelectorAll('.thumb-card')[2].querySelector('button[title="查看大图与说明"]').click()`)
  await sleep(600)
  const drawer = await j(`(() => { const d = document.querySelector('.design-drawer'); if (!d) return { open: false }; const r = d.getBoundingClientRect(); return { open: r.width > 100, w: Math.round(r.width), overflow: d.scrollWidth > innerWidth + 1 }; })()`)
  ok(`${tag} 模板抽屉可用且不超屏`, drawer.open && !drawer.overflow, JSON.stringify(drawer))
  await shot(`${OUT}/${tag}-drawer.png`)
  await c.eval(`(() => { const btn = [...document.querySelectorAll('.design-drawer button')].find(b => b.innerText.includes('使用这套模板')); btn && btn.click(); return true; })()`)
  await sleep(400)

  // 编辑 tab 切换 + 输入
  await c.eval(`document.querySelector('.editor-column').scrollIntoView({ block: 'start' })`)
  await sleep(200)
  const tabs = await j(`[...document.querySelectorAll('.editor-column .el-tabs__item')].map(t => t.innerText.trim())`)
  ok(`${tag} 编辑标签齐全`, tabs.length >= 5, JSON.stringify(tabs))
  await c.eval(`(() => { const t = [...document.querySelectorAll('.editor-column .el-tabs__item')].find(x => x.innerText.includes('模块')); t.click(); return true; })()`)
  await sleep(400)
  await shot(`${OUT}/${tag}-sections.png`)

  // 整页截图
  await c.eval(`window.scrollTo(0, 0)`)
  await sleep(200)
  await shot(`${OUT}/${tag}-full.png`, { full: true })
  report(`${tag} 控制台错误`, c.errors)
  report(`${tag} 失败请求`, c.requests)
  c.close()
}

await audit(390, 844, 'mobile', true)
await audit(820, 1180, 'tablet', true)
report('移动/平板结果', results)
report('失败项', results.filter((r) => !r.pass))
process.exit(results.some((r) => !r.pass) ? 1 : 0)
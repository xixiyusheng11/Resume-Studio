import { launch, report, sleep, withTimeout, SHOT_DIR } from './cdp.mjs'

const URL = process.env.APP_URL || 'http://localhost:4173/'
const results = []
const ok = (name, pass, extra = '') => results.push({ name, pass: !!pass, extra })
const shot = (c, file, opts) => withTimeout(c.shot(file, opts), 20000, '截图').catch((e) => console.log(`[warn] ${e.message}`))

const TABS = ['基本信息', '职业与技能', '经历内容', '技能与总结', '模块管理', '数据与备份']

/** 当前可见的编辑区滚动容器 */
const visibleScroll = `(() => {
  const list = [...document.querySelectorAll('.editor-column .work-scroll')].filter(el => el.clientHeight > 0 && el.offsetParent !== null);
  return list[0] || null;
})()`

async function checkEditorScroll(c, label) {
  for (const t of TABS) {
    await c.eval(`(() => { [...document.querySelectorAll('.editor-tabs .el-tabs__item')].find(x => x.innerText.trim() === '${t}').click(); return true })()`)
    await sleep(350)
    const m = await c.eval(`(() => { const el = ${visibleScroll}; if (!el) return null; el.scrollTop = 260; const reached = el.scrollTop; el.scrollTop = 0; return { sh: el.scrollHeight, ch: el.clientHeight, reached }; })()`)
    if (!m) {
      ok(`${label}「${t}」可滚动`, false, '找不到滚动容器')
      continue
    }
    const max = m.sh - m.ch
    const pass = max <= 4 || m.reached >= Math.min(260, max) - 2
    ok(`${label}「${t}」可滚动`, pass, `scrollHeight=${m.sh} clientHeight=${m.ch} scrollTop=${m.reached}`)
  }
}

/* ---------------- 桌面 ---------------- */
const c = await launch({ width: 1600, height: 1000 })
process.on('unhandledRejection', (e) => {
  console.error('[fatal]', e)
  report('布局验证结果（中断前）', results)
  report('控制台错误', c.errors)
  process.exit(1)
})
await c.goto(URL, 1600)

await checkEditorScroll(c, '桌面')
await c.eval(`(() => { [...document.querySelectorAll('.editor-tabs .el-tabs__item')].find(x => x.innerText.trim() === '基本信息').click(); return true })()`)
await sleep(300)

const rect = (sel) => c.eval(`(() => { const el = document.querySelector('${sel}'); if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; })()`)

/* 拖拽编辑台分隔条 */
const before = await rect('.editor-column')
const sp = await c.eval(`(() => { const el = document.querySelectorAll('.splitter-v')[0]; const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`)
await c.mouse('mousePressed', sp.x, sp.y, 1)
for (let i = 1; i <= 6; i++) {
  await c.mouse('mouseMoved', sp.x + i * 25, sp.y, 0, 1)
  await sleep(30)
}
await c.mouse('mouseReleased', sp.x + 150, sp.y, 1)
await sleep(300)
const after = await rect('.editor-column')
ok('桌面拖拽调整编辑台宽度', after.w > before.w + 120, `${Math.round(before.w)} -> ${Math.round(after.w)}`)
const persisted = await c.eval(`JSON.parse(localStorage.getItem('resume-studio-layout-v1')).editorPct`)
ok('布局比例已持久化', persisted > 45, `editorPct=${persisted}`)

/* 双击复位 */
await c.eval(`(() => { document.querySelectorAll('.splitter-v')[0].dispatchEvent(new MouseEvent('dblclick', { bubbles: true })); return true })()`)
await sleep(250)
const resetW = await rect('.editor-column')
ok('双击分隔条恢复默认宽度', Math.abs(resetW.w - before.w) < 8, `${Math.round(resetW.w)} vs ${Math.round(before.w)}`)

/* 拖拽控制区分隔条 */
const railBefore = await rect('.design-rail')
const sp2 = await c.eval(`(() => { const el = document.querySelectorAll('.splitter-v')[1]; const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`)
await c.mouse('mousePressed', sp2.x, sp2.y, 1)
for (let i = 1; i <= 5; i++) {
  await c.mouse('mouseMoved', sp2.x - i * 20, sp2.y, 0, 1)
  await sleep(30)
}
await c.mouse('mouseReleased', sp2.x - 100, sp2.y, 1)
await sleep(300)
const railAfter = await rect('.design-rail')
ok('桌面拖拽调整控制区宽度', railAfter.w > railBefore.w + 80, `${Math.round(railBefore.w)} -> ${Math.round(railAfter.w)}`)

/* 收起编辑台 -> 预览变宽且自适应缩放重算 */
const zoomBefore = await c.eval(`document.querySelector('.preview-toolbar').innerText.match(/(\\d+)%/)?.[1]`)
await c.click('.pane-toggle')
await sleep(500)
const collapsedEditor = await rect('.editor-column')
const stripVisible = await c.eval(`!!document.querySelector('.editor-column .pane-strip')`)
const zoomAfter = await c.eval(`document.querySelector('.preview-toolbar').innerText.match(/(\\d+)%/)?.[1]`)
ok('收起编辑台为窄条', collapsedEditor.w <= 50 && stripVisible, `w=${Math.round(collapsedEditor.w)}`)
ok('收起后预览自适应放大', Number(zoomAfter) > Number(zoomBefore), `${zoomBefore}% -> ${zoomAfter}%`)
await shot(c, `${SHOT_DIR}/layout-editor-collapsed.png`)
await c.click('.editor-column .pane-strip')
await sleep(400)
const restored = await rect('.editor-column')
ok('点击窄条展开编辑台', restored.w > 300, `w=${Math.round(restored.w)}`)

/* 收起控制区 */
await c.click('.rail-collapse')
await sleep(400)
const railHidden = await c.eval(`(() => { const el = document.querySelector('.design-rail'); return getComputedStyle(el).display === 'none' })()`)
const railStrip = await c.eval(`!!document.querySelector('.rail-strip')`)
ok('收起个性化控制区', railHidden && railStrip)
await c.click('.rail-strip')
await sleep(400)
const railBack = await rect('.design-rail')
ok('展开个性化控制区', railBack.w > 260, `w=${Math.round(railBack.w)}`)

/* 刷新后布局保持 */
await c.eval(`(() => { document.querySelectorAll('.splitter-v')[0].dispatchEvent(new MouseEvent('dblclick', { bubbles: true })); return true })()`)
await c.click('.pane-toggle')
await sleep(300)
await c.goto(URL, 1200)
const reloadCollapsed = await c.eval(`!!document.querySelector('.editor-column .pane-strip')`)
ok('刷新后收起状态保持', reloadCollapsed)
await c.click('.editor-column .pane-strip')
await sleep(300)

/* 页眉「重置窗口布局」 */
await c.eval(`(() => { [...document.querySelectorAll('.app-header button')].find(b => b.innerText.trim().startsWith('更多')).click(); return true })()`)
await sleep(350)
await c.eval(`(() => { [...document.querySelectorAll('.el-dropdown-menu__item')].find(b => b.innerText.includes('重置窗口布局')).click(); return true })()`)
await sleep(350)
const layoutReset = await c.eval(`JSON.parse(localStorage.getItem('resume-studio-layout-v1'))`)
ok('重置窗口布局', layoutReset.editorPct === 40 && layoutReset.railW === 348 && !layoutReset.editorCollapsed, JSON.stringify(layoutReset))
await shot(c, `${SHOT_DIR}/layout-desktop.png`)
c.close()

/* ---------------- 移动端 ---------------- */
const m = await launch({ width: 390, height: 844, mobile: true, port: 9400 })
await m.goto(URL, 1600)
await checkEditorScroll(m, '移动端')

const overflow = await m.eval(`document.documentElement.scrollWidth`)
ok('移动端无横向溢出', overflow <= 390, `scrollWidth=${overflow}`)

/* 横向分隔条调整编辑台高度 */
const mh0 = await m.eval(`document.querySelector('.editor-column').getBoundingClientRect().height`)
await m.eval(`(() => { document.querySelector('.splitter-h').scrollIntoView({ block: 'center' }); return true })()`)
await sleep(200)
const hs2 = await m.eval(`(() => { const r = document.querySelector('.splitter-h').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`)
await m.mouse('mousePressed', hs2.x, hs2.y, 1)
for (let i = 1; i <= 5; i++) {
  await m.mouse('mouseMoved', hs2.x, hs2.y - i * 20, 0, 1)
  await sleep(30)
}
await m.mouse('mouseReleased', hs2.x, hs2.y - 100, 1)
await sleep(300)
const mh1 = await m.eval(`document.querySelector('.editor-column').getBoundingClientRect().height`)
ok('移动端拖拽调整编辑台高度', mh1 < mh0 - 80, `${Math.round(mh0)} -> ${Math.round(mh1)}`)

/* 移动端收起编辑台与控制区 */
await m.eval(`window.scrollTo(0, 0); true`)
await sleep(200)
await m.click('.pane-toggle')
await sleep(350)
const mCollapsed = await m.eval(`document.querySelector('.editor-column').getBoundingClientRect().height`)
ok('移动端收起编辑台', mCollapsed <= 50, `h=${Math.round(mCollapsed)}`)
await m.click('.editor-column .pane-strip')
await sleep(350)
await m.eval(`(() => { document.querySelector('.rail-collapse').scrollIntoView({ block: 'center' }); return true })()`)
await sleep(250)
await m.click('.rail-collapse')
await sleep(350)
const mRailStrip = await m.eval(`!!document.querySelector('.rail-strip')`)
ok('移动端收起控制区', mRailStrip)
await m.eval(`(() => { document.querySelector('.rail-strip').scrollIntoView({ block: 'center' }); return true })()`)
await sleep(250)
await m.click('.rail-strip')
await sleep(350)
const mRailBack = await m.eval(`getComputedStyle(document.querySelector('.design-rail')).display !== 'none'`)
ok('移动端展开控制区', mRailBack)
await shot(m, `${SHOT_DIR}/layout-mobile.png`, { full: false })
m.close()

report('布局验证结果', results)
const failed = results.filter((r) => !r.pass)
report('失败项', failed)
report('控制台错误', [...c.errors, ...m.errors])
process.exit(failed.length ? 1 : 0)
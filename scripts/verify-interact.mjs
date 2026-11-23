import { launch, report, sleep, SHOT_DIR } from './cdp.mjs'

const URL = process.env.APP_URL || 'http://localhost:4173/'
const OUT = SHOT_DIR
const results = []
const ok = (name, pass, extra = '') => results.push({ name, pass: !!pass, extra })

const c = await launch({ width: 1600, height: 1000 })
await c.goto(URL, 1600)
await c.eval(`window.__store = document.querySelector('#app').__vue_app__.config.globalProperties.$pinia._s.get('resume'); true`)
/** 页面内先 stringify，避免响应式 Proxy 跨进程序列化丢字段 */
const j = (expr) => c.eval(`JSON.stringify(${expr})`).then((s) => JSON.parse(s))

const fingerprint = () =>
  j(`(() => { const d = window.__store.data; return [d.basic, d.techs, d.skillLines, d.skillTags, d.educations, d.experiences, d.projects, d.awards, d.customSections, d.summary]; })()`)
const sheetText = () => c.eval(`(document.querySelector('.preview-stage .rp-sheet')||{}).innerText || ''`)
const setInput = (selector, value) =>
  c.eval(`(() => { const el = ${selector}; if (!el) return false; el.scrollIntoView({ block: 'center' }); const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; setter.call(el, ${JSON.stringify(value)}); el.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`)

const base = JSON.stringify(await fingerprint())
const baseText = await sheetText()
ok('首屏有内容与纸张', baseText.includes('林知远') && baseText.length > 500, `${baseText.length} 字`)

/* ---------- 1. 32 套模板逐一点选：内容不丢、纸张可见 ---------- */
const mustHave = await j(`(() => { const d = window.__store.data; return [...d.experiences.map(e=>e.company), ...d.projects.map(p=>p.name), ...d.educations.map(e=>e.school), ...d.customSections.map(s=>s.title), d.basic.name]; })()`)
const layoutsSeen = {}
const typoBad = []
const count = await c.eval(`document.querySelectorAll('.thumb-card').length`)
for (let i = 0; i < count; i++) {
  await c.eval(`document.querySelectorAll('.thumb-card')[${i}].scrollIntoView({ block: 'center' })`)
  await sleep(60)
  await c.click('.thumb-card', { nth: i })
  await sleep(240)
  const info = await j(`(() => {
    const s = window.__store; const sheet = document.querySelector('.preview-stage .rp-sheet');
    const r = sheet.getBoundingClientRect();
    /* 排版体检：姓名必须单行；联系方式允许在软换行点（wbr）折行，但任何一个词段内部不能再断。
       Range 的 rect 数会把 wbr/多文本节点各算一个，改用高度 ÷ 行高换算行数（与缩放无关）。 */
    const scale = r.width / sheet.offsetWidth;
    const lineCount = (node) => {
      const rg = document.createRange(); rg.selectNodeContents(node);
      const lh = parseFloat(getComputedStyle(node.parentElement || node).lineHeight) * scale;
      return Math.max(1, Math.round(rg.getBoundingClientRect().height / lh));
    };
    const lines = (node) => { const rg = document.createRange(); rg.selectNodeContents(node); return rg.getClientRects().length; };
    const nameEl = sheet.querySelector('.rp-name');
    const wraps = [];
    sheet.querySelectorAll('.rp-contact-value').forEach((v) => {
      const broken = [...v.childNodes].filter((x) => x.nodeType === 3 && x.textContent.trim() && lineCount(x) > 1);
      if (broken.length) wraps.push(v.textContent.trim().slice(0, 28));
    });
    return { id: s.data.meta.designId, layout: s.design.layout, h: Math.round(r.height), text: sheet.innerText, nameLines: nameEl ? lines(nameEl) : 0, wraps, fp: JSON.stringify([s.data.basic, s.data.techs, s.data.skillLines, s.data.skillTags, s.data.educations, s.data.experiences, s.data.projects, s.data.awards, s.data.customSections, s.data.summary]) };
  })()`)
  layoutsSeen[info.layout] = (layoutsSeen[info.layout] || 0) + 1
  if (info.nameLines !== 1 || info.wraps.length) typoBad.push({ id: info.id, layout: info.layout, nameLines: info.nameLines, wraps: info.wraps })
  const missing = mustHave.filter((t) => !info.text.includes(t))
  ok(`模板 ${i + 1}/${count} ${info.id}`, info.fp === base && missing.length === 0 && info.h > 300, missing.length ? `缺少:${missing.join(',')}` : `${info.layout} ${info.h}px`)
  if (['sidebar-left', 'banner', 'timeline', 'academic', 'compact'].includes(info.layout) && !layoutsSeen['shot_' + info.layout]) {
    layoutsSeen['shot_' + info.layout] = true
    await c.eval(`document.querySelector('.preview-stage').scrollTo({ top: 0 })`)
    await sleep(200)
    await c.shot(`${OUT}/layout-${info.layout}.png`)
  }
}
report('版式覆盖', layoutsSeen)
ok('32 套模板姓名均单行、联系方式不拦腰断词', typoBad.length === 0, JSON.stringify(typoBad.slice(0, 8)))

/* ---------- 2. 常驻控件实时生效 ---------- */
await c.eval(`document.querySelector('.rail-scroll').scrollTo({ top: 0 })`)
const fsBefore = await j(`window.__store.design.fontSize`)
await c.eval(`(() => { const ctl = [...document.querySelectorAll('.design-rail .ctl')].find(el => el.innerText.startsWith('正文字号')); ctl.scrollIntoView({ block: 'center' }); ctl.querySelector('.el-slider__button-wrapper').focus(); return true; })()`)
for (let i = 0; i < 5; i++) await c.key('ArrowRight', { code: 'ArrowRight', windowsVirtualKeyCode: 39 })
const fsAfter = await j(`({ fs: window.__store.design.fontSize, px: parseFloat(getComputedStyle(document.querySelector('.preview-stage .rp-sheet')).fontSize), count: window.__store.personalizationCount })`)
ok('字号滑杆键盘调节实时生效', fsAfter.fs > fsBefore && Math.abs(fsAfter.px - (fsAfter.fs * 96) / 72) < 0.01 && fsAfter.count > 0, JSON.stringify(fsAfter))

const themeBefore = await j(`window.__store.design.themeColor`)
await c.click('.design-rail .swatch', { nth: 4 })
const themeAfter = await j(`({ theme: window.__store.design.themeColor, css: getComputedStyle(document.querySelector('.preview-stage .rp-sheet')).getPropertyValue('--rp-theme').trim() })`)
ok('配色即时应用', themeAfter.theme !== themeBefore && themeAfter.css === themeAfter.theme, JSON.stringify(themeAfter))

async function pickSelect(label, option) {
  await c.eval(`(() => { const ctl = [...document.querySelectorAll('.design-rail .ctl')].find(el => (el.querySelector('.ctl-label span')||{}).innerText === ${JSON.stringify(label)}); ctl.scrollIntoView({ block: 'center' }); ctl.querySelector('.el-select__wrapper').click(); return true; })()`)
  await sleep(350)
  const found = await c.eval(`(() => { const items = [...document.querySelectorAll('.el-select-dropdown__item')].filter(el => el.offsetParent !== null); const hit = items.find(el => el.innerText.trim() === ${JSON.stringify(option)}); if (!hit) return false; hit.click(); return true; })()`)
  await sleep(300)
  return found
}
ok('打开要点符号下拉', await pickSelect('要点符号', '星号'))
const glyph = await j(`({ g: window.__store.design.bulletGlyph, content: getComputedStyle(document.querySelector('.preview-stage .rp-bullet'), '::before').content })`)
ok('要点符号=星号 且纸张渲染 ★', glyph.g === 'star' && glyph.content.includes('★'), JSON.stringify(glyph))

ok('打开版式下拉', await pickSelect('整体版式', '左侧栏'))
const side = await j(`({ layout: window.__store.design.layout, side: !!document.querySelector('.preview-stage .rp-side'), sideW: Math.round((document.querySelector('.preview-stage .rp-side')||{getBoundingClientRect:()=>({width:0})}).getBoundingClientRect().width) })`)
ok('左侧栏渲染出侧栏', side.layout === 'sidebar-left' && side.side && side.sideW > 80, JSON.stringify(side))
await c.shot(`${OUT}/control-sidebar.png`)

const numBefore = await j(`window.__store.design.sectionNumbering`)
await c.eval(`(() => { const hit = [...document.querySelectorAll('.design-rail .ctl-switch')].find(el => el.innerText.includes('章节自动编号')); hit.scrollIntoView({ block: 'center' }); hit.querySelector('.el-switch').click(); return true; })()`)
await sleep(300)
const numAfter = await j(`({ n: window.__store.design.sectionNumbering, visible: [...document.querySelectorAll('.preview-stage .rp-section-num')].filter(el => getComputedStyle(el).display !== 'none').length })`)
ok('章节编号开关翻转生效', numAfter.n === !numBefore && (numAfter.n ? numAfter.visible > 0 : true), JSON.stringify({ numBefore, ...numAfter }))

/* ---------- 3. 模块显隐 + 撤销条 + Ctrl+Z ---------- */
await c.eval(`(() => { const hit = [...document.querySelectorAll('.section-row')].find(el => el.innerText.includes('荣誉奖项')); hit.scrollIntoView({ block: 'center' }); hit.querySelector('button[title="显示 / 隐藏"]').click(); return true; })()`)
await sleep(350)
const hiddenState = await j(`({ hidden: window.__store.data.meta.hidden.includes('awards'), text: document.querySelector('.preview-stage .rp-sheet').innerText.includes('ACM-ICPC'), bar: !!document.querySelector('.undo-bar'), label: (document.querySelector('.undo-bar-label')||{}).innerText || '' })`)
ok('隐藏模块即时从纸张移除', hiddenState.hidden && !hiddenState.text, JSON.stringify(hiddenState))
ok('撤销条指向刚刚的隐藏操作', hiddenState.bar && hiddenState.label.includes('隐藏模块'), hiddenState.label)
await c.shot(`${OUT}/undo-bar.png`)
await c.click('.undo-bar button', { nth: 0 })
await sleep(350)
const undone = await j(`({ hidden: window.__store.data.meta.hidden.includes('awards'), text: document.querySelector('.preview-stage .rp-sheet').innerText.includes('ACM-ICPC') })`)
ok('撤销条恢复模块', !undone.hidden && undone.text, JSON.stringify(undone))

await c.eval(`(() => { const hit = [...document.querySelectorAll('.section-row')].find(el => el.querySelector('button[title="删除自定义模块"]')); hit.querySelector('button[title="删除自定义模块"]').click(); return true; })()`)
await sleep(400)
const removed = await j(`window.__store.data.customSections.length`)
await c.key('z', { code: 'KeyZ', windowsVirtualKeyCode: 90, modifiers: 2 })
await sleep(400)
const restored = await j(`window.__store.data.customSections.length`)
ok('Ctrl+Z 恢复删除的模块', restored === removed + 1, `${removed} -> ${restored}`)

/* ---------- 4. 新增自定义模块并在编辑器里填写 ---------- */
await c.eval(`(() => { const chip = [...document.querySelectorAll('.design-rail .chip')].find(el => el.innerText === '专利成果'); chip.scrollIntoView({ block: 'center' }); chip.click(); return true; })()`)
await sleep(400)
ok('快捷新增自定义模块', await j(`window.__store.data.customSections.some(s => s.title === '专利成果') && window.__store.data.meta.sectionOrder.some(k => k.startsWith('custom:'))`))
await c.eval(`(() => { const tab = [...document.querySelectorAll('.editor-column .el-tabs__item')].find(el => el.innerText.includes('模块管理')); tab.click(); return true; })()`)
await sleep(400)
await c.eval(`(() => { const card = [...document.querySelectorAll('.editor-column input[placeholder="模块名称"]')].find(el => el.value === '专利成果').closest('.rounded-xl'); card.scrollIntoView({ block: 'center' }); [...card.querySelectorAll('button')].find(b => b.innerText.includes('添加一条')).click(); return true; })()`)
await sleep(300)
const filled = await setInput(`(() => { const card = [...document.querySelectorAll('.editor-column input[placeholder="模块名称"]')].find(el => el.value === '专利成果').closest('.rounded-xl'); return card.querySelector('input[placeholder^="标题"]'); })()`, '一种订单幂等控制方法')
await sleep(400)
const added = await j(`({ inSheet: document.querySelector('.preview-stage .rp-sheet').innerText.includes('专利成果'), item: document.querySelector('.preview-stage .rp-sheet').innerText.includes('一种订单幂等控制方法') })`)
ok('填写后的自定义模块进入纸张', filled && added.inSheet && added.item, JSON.stringify({ filled, ...added }))
await c.shot(`${OUT}/custom-section.png`)

/* ---------- 5. 模板库搜索 / 分组 / 详情抽屉 ---------- */
await c.eval(`document.querySelector('.rail-scroll').scrollTo({ top: 0 })`)
await sleep(200)
await c.click('.design-rail input[placeholder="搜索模板、岗位或风格"]')
await c.type('设计')
await sleep(400)
const searched = await j(`[...document.querySelectorAll('.thumb-name')].map(el=>el.innerText)`)
ok('搜索过滤模板', searched.length > 0 && searched.length < 32, JSON.stringify(searched))
await c.shot(`${OUT}/gallery-search.png`)
await setInput(`document.querySelector('.design-rail input[placeholder="搜索模板、岗位或风格"]')`, '')
await sleep(300)
await c.eval(`(() => { [...document.querySelectorAll('.design-rail .chip')].find(el => el.innerText === '金融法务').click(); return true; })()`)
await sleep(300)
const grouped = await j(`[...document.querySelectorAll('.thumb-name')].map(el=>el.innerText)`)
ok('分组筛选', grouped.length > 0 && grouped.length < 32, JSON.stringify(grouped))
await c.eval(`(() => { [...document.querySelectorAll('.design-rail .chip')].find(el => el.innerText === '全部').click(); return true; })()`)
await sleep(300)

await c.click('.thumb-card button[title="查看大图与说明"]', { nth: 2 })
await sleep(600)
const drawer = await j(`(() => { const d = document.querySelector('.design-drawer'); if (!d) return null; const r = d.getBoundingClientRect(); return { w: Math.round(r.width), sheet: !!d.querySelector('.rp-sheet'), btn: [...d.querySelectorAll('button')].some(b => b.innerText.includes('使用这套模板')) }; })()`)
ok('详情抽屉带实时预览', drawer && drawer.sheet && drawer.btn && drawer.w > 300, JSON.stringify(drawer))
await c.shot(`${OUT}/drawer.png`)
await c.eval(`(() => { const b = [...document.querySelector('.design-drawer').querySelectorAll('button')].find(b => b.innerText.includes('使用这套模板')); b.click(); return true; })()`)
await sleep(500)
ok('抽屉内套用模板', await j(`window.__store.data.meta.designId.length > 0`))

/* ---------- 6. 我的样式：保存 / 应用 ---------- */
await setInput(`[...document.querySelectorAll('.design-rail input')].find(el => el.placeholder === '样式名称')`, '验证样式')
await sleep(200)
await c.eval(`(() => { [...document.querySelectorAll('.design-rail button')].find(el => el.innerText.trim() === '保存').click(); return true; })()`)
await sleep(400)
const saved = await j(`window.__store.data.meta.presets.map(p => ({ name: p.name, keys: Object.keys(p.tokens) }))`)
ok('保存我的样式含差量令牌', saved.some((p) => p.name === '验证样式' && p.keys.length > 0), JSON.stringify(saved))
await c.eval(`window.__store.resetDesign(); true`)
await sleep(300)
await c.eval(`(() => { [...document.querySelectorAll('.preset-row button')].find(el => el.innerText.trim() === '应用').click(); return true; })()`)
await sleep(400)
const appliedStyle = await j(`({ count: window.__store.personalizationCount, theme: window.__store.design.themeColor })`)
ok('应用我的样式恢复个性化', appliedStyle.count > 0, JSON.stringify(appliedStyle))

/* ---------- 6b. 我的样式：行内重命名，不弹浏览器原生对话框 ---------- */
let dialogSeen = false
c.on('Page.javascriptDialogOpening', () => { dialogSeen = true })
await c.eval(`(() => { const row = document.querySelector('.preset-row'); const b = [...row.querySelectorAll('button')].find(el => el.title === '重命名'); b.click(); return true; })()`)
await sleep(300)
const renameBox = await j(`(() => { const el = document.querySelector('.preset-rename'); if (!el) return null; const r = el.getBoundingClientRect(); return { focused: document.activeElement === el, value: el.value, w: Math.round(r.width), h: Math.round(r.height) }; })()`)
ok('重命名转为行内输入并自动聚焦', renameBox && renameBox.focused && renameBox.w > 60, JSON.stringify(renameBox))
await c.shot(`${OUT}/preset-rename.png`)
await c.eval(`(() => { const el = document.querySelector('.preset-rename'); const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set; setter.call(el, '投递版·改'); el.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`)
await sleep(200)
await c.key('Enter', { code: 'Enter', windowsVirtualKeyCode: 13 })
await sleep(400)
const renamed = await j(`window.__store.data.meta.presets.map(p => p.name)`)
ok('回车提交重命名且无原生弹窗', renamed.includes('投递版·改') && !dialogSeen, JSON.stringify({ renamed, dialogSeen }))

/* ---------- 7. 关页落盘 + 刷新恢复 ---------- */
const beforeReload = await j(`({ id: window.__store.data.meta.designId, fs: window.__store.design.fontSize, presets: window.__store.data.meta.presets.length, custom: window.__store.data.customSections.length, overrides: Object.keys(window.__store.data.meta.overrides).length })`)
await c.eval(`window.dispatchEvent(new Event('pagehide')); true`)
await sleep(300)
await c.goto(URL, 1600)
await c.eval(`window.__store = document.querySelector('#app').__vue_app__.config.globalProperties.$pinia._s.get('resume'); true`)
await sleep(600)
const afterReload = await j(`({ id: window.__store.data.meta.designId, fs: window.__store.design.fontSize, presets: window.__store.data.meta.presets.length, custom: window.__store.data.customSections.length, overrides: Object.keys(window.__store.data.meta.overrides).length })`)
ok('关页落盘后刷新完整恢复', JSON.stringify(beforeReload) === JSON.stringify(afterReload), JSON.stringify({ beforeReload, afterReload }))

report('交互验证结果', results)
const failed = results.filter((r) => !r.pass)
report('失败项', failed)
report('控制台错误', c.errors)
report('失败请求', c.requests)
await c.shot(`${OUT}/final-desktop.png`)
c.close()
process.exit(failed.length ? 1 : 0)
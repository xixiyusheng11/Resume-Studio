import { launch, report, sleep, SHOT_DIR } from './cdp.mjs'

const URL = process.env.APP_URL || 'http://localhost:4173/'
const OUT = SHOT_DIR

const c = await launch({ width: 1600, height: 1000 })
await c.goto(URL, 1800)

const layout = await c.eval(`(() => {
  const rect = (s) => { const el = document.querySelector(s); if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; };
  const overflow = [];
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    if (el.scrollWidth > el.clientWidth + 2 && cs.overflowX !== 'auto' && cs.overflowX !== 'scroll' && el.clientWidth > 0) {
      overflow.push({ sel: el.className && typeof el.className === 'string' ? el.className.slice(0, 60) : el.tagName, sw: el.scrollWidth, cw: el.clientWidth });
    }
  }
  const rail = document.querySelector('.rail-scroll');
  const stage = document.querySelector('.preview-stage');
  return {
    viewport: { w: innerWidth, h: innerHeight },
    docScrollW: document.documentElement.scrollWidth,
    header: rect('.app-header'),
    editor: rect('.editor-column'),
    preview: rect('.preview-column'),
    rail: rect('.design-rail'),
    railScroll: rail ? { sh: rail.scrollHeight, ch: rail.clientHeight, overflowY: getComputedStyle(rail).overflowY } : null,
    stage: stage ? { sh: stage.scrollHeight, ch: stage.clientHeight, sw: stage.scrollWidth, cw: stage.clientWidth } : null,
    sheet: rect('.preview-stage .rp-sheet'),
    toolbar: rect('.preview-toolbar'),
    meta: rect('.preview-meta'),
    guides: document.querySelectorAll('.page-guide').length,
    pagesTag: (document.querySelector('.preview-toolbar')||{}).innerText,
    railGroups: [...document.querySelectorAll('.rail-group')].map(g => (g.querySelector('.rail-group-title')||g).innerText.split('\\n')[0]),
    ctlCount: document.querySelectorAll('.design-rail .ctl').length,
    ctlBreakdown: {
      selectOrSlider: document.querySelectorAll('.design-rail .ctl').length,
      switch: document.querySelectorAll('.design-rail .ctl-switch').length,
      colorPicker: document.querySelectorAll('.design-rail .el-color-picker').length,
      swatch: document.querySelectorAll('.design-rail .swatch').length,
      sectionRow: document.querySelectorAll('.design-rail .section-row').length,
      textInput: document.querySelectorAll('.design-rail input[type="text"]').length
    },
    thumbs: document.querySelectorAll('.thumb-card').length,
    overflow: overflow.slice(0, 25),
    bodyFont: getComputedStyle(document.body).fontFamily
  };
})()`)
report('桌面布局 1600x1000', layout)

await c.shot(`${OUT}/desktop-1600.png`)
await c.shot(`${OUT}/desktop-full.png`, { full: true })

// 控制区滚动到底，确认 sticky 操作条与最后一组可见
await c.eval(`document.querySelector('.rail-scroll').scrollTo({top: 99999})`)
await sleep(400)
await c.shot(`${OUT}/rail-bottom.png`)
const railBottom = await c.eval(`(() => { const r = document.querySelector('.rail-scroll'); const a = document.querySelector('.rail-actions'); const ar = a.getBoundingClientRect(); return { scrollTop: r.scrollTop, max: r.scrollHeight - r.clientHeight, actions: { y: Math.round(ar.y), h: Math.round(ar.height), bottom: Math.round(ar.bottom) }, vh: innerHeight, lastGroupVisible: (()=>{const gs=[...document.querySelectorAll('.rail-group')];const last=gs[gs.length-1].getBoundingClientRect();return {y:Math.round(last.y),h:Math.round(last.height)};})() }; })()`)
report('控制区滚动', railBottom)

report('控制台错误', c.errors)
report('失败请求', c.requests)
c.close()
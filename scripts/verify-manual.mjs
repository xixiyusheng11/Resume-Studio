// 说明书轻量验收：桌面/移动渲染与交互冒烟 + PDF 副本结构检查（不重新生成 PDF，生成走 npm run manual）
import { launch, report, sleep } from './cdp.mjs'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { PDFDocument } from 'pdf-lib'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const URL = pathToFileURL(join(ROOT, 'docs', 'Resume-Studio-使用说明书.html')).href
const results = []
const ok = (name, pass, extra = '') => results.push({ name, pass: !!pass, extra })
process.on('unhandledRejection', (e) => {
  console.error('[fatal]', e)
  report('说明书结果（中断前）', results)
  process.exit(1)
})

/* ---------- 桌面 ---------- */
const c = await launch({ port: 9520, width: 1600, height: 1000 })
/* headless 不推进合成器平滑滚动：用 reduced-motion 让锚点/scrollIntoView 瞬时落点（CSS 已适配） */
await c.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
await c.goto(URL, 1500)
const j = (expr) => c.eval(`JSON.stringify(${expr})`).then((s) => JSON.parse(s))

const base = await j(`(() => {
  const imgs = [...document.querySelectorAll('figure.fig img')];
  const links = [...document.querySelectorAll('#toc a')];
  return {
    figs: imgs.length,
    loaded: imgs.filter(i => i.naturalWidth > 0).length,
    links: links.length,
    missing: links.filter(a => !document.querySelector(a.getAttribute('href'))).map(a => a.getAttribute('href')),
    hots: document.querySelectorAll('#fig01 .hot').length,
    svgs: document.querySelectorAll('.diagram svg').length,
    faqs: document.querySelectorAll('details.faq').length,
    scrollW: document.documentElement.scrollWidth, innerW: innerWidth,
  };
})()`)
ok('19 张配图全部解码', base.figs === 19 && base.loaded === 19, `${base.loaded}/${base.figs}`)
ok('目录 18 条锚点全部存在', base.links === 18 && base.missing.length === 0, JSON.stringify(base.missing))
ok('总览 8 热点 + 3 流程图解 + 9 FAQ', base.hots === 8 && base.svgs === 3 && base.faqs === 9, JSON.stringify({ hots: base.hots, svgs: base.svgs, faqs: base.faqs }))
ok('桌面无横向溢出', base.scrollW <= base.innerW + 1, `${base.scrollW}/${base.innerW}`)
ok('桌面零控制台错误', c.errors.length === 0, JSON.stringify(c.errors.slice(0, 4)))

await c.click('#toc a[href="#ch12"]')
await sleep(400)
const spy = await j(`(() => {
  const r = document.querySelector('#ch12').getBoundingClientRect();
  const on = document.querySelector('#toc a.on');
  return { top: Math.round(r.top), on: on && on.getAttribute('href'), crumb: document.getElementById('crumb').textContent };
})()`)
ok('目录跳转 + scrollspy + 面包屑', spy.top > -40 && spy.top < 300 && spy.on === '#ch12' && spy.crumb.includes('导出'), JSON.stringify(spy))

await c.eval(`document.querySelector('#fig01').scrollIntoView({ block: 'center' })`)
await sleep(250)
await c.click('#fig01 .hot[href="#ch09"]')
await sleep(400)
const hot = await j(`Math.round(document.querySelector('#ch09').getBoundingClientRect().top)`)
ok('总览热点可点击跳转', hot > -40 && hot < 300, `top=${hot}`)

await c.click('#fig02 img')
await sleep(250)
const lbOn = await j(`({ on: document.getElementById('lightbox').classList.contains('on'), len: document.getElementById('lbImg').src.length })`)
ok('配图点击放大', lbOn.on && lbOn.len > 10000, `src=${lbOn.len}B`)
await c.key('Escape', { code: 'Escape', windowsVirtualKeyCode: 27 })
await sleep(200)
ok('Esc 关闭放大', await c.eval(`!document.getElementById('lightbox').classList.contains('on')`))

await c.eval(`(() => { const i = document.getElementById('tocFilter'); i.value = '导出'; i.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`)
await sleep(150)
const filt = await j(`[...document.querySelectorAll('#toc a')].filter(a => a.style.display !== 'none').map(a => a.getAttribute('href'))`)
ok('目录过滤生效', filt.length > 0 && filt.length < 18 && filt.includes('#ch12'), JSON.stringify(filt))

await c.click('details.faq summary')
await sleep(200)
ok('FAQ 可展开', await c.eval(`document.querySelector('details.faq').open`))

await c.eval(`scrollTo(0, document.documentElement.scrollHeight)`)
await sleep(300)
const prog = await c.eval(`parseFloat(document.getElementById('progress').style.width) || 0`)
ok('阅读进度条随滚动推进', prog > 90, `${prog.toFixed(1)}%`)
c.close()

/* ---------- 移动端 ---------- */
const m = await launch({ port: 9521, width: 390, height: 844, mobile: true })
await m.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
await m.goto(URL, 1500)
const mj = (expr) => m.eval(`JSON.stringify(${expr})`).then((s) => JSON.parse(s))
const mob = await mj(`(() => {
  const aside = document.querySelector('aside').getBoundingClientRect();
  const fab = document.getElementById('tocFab').getBoundingClientRect();
  const imgs = [...document.querySelectorAll('figure.fig img')];
  return { asideRight: Math.round(aside.right), fabW: Math.round(fab.width), loaded: imgs.filter(i => i.naturalWidth > 0).length, scrollW: document.documentElement.scrollWidth, innerW: innerWidth };
})()`)
ok('移动端目录抽屉 + 悬浮按钮', mob.asideRight <= 1 && mob.fabW > 40, JSON.stringify(mob))
ok('移动端配图全解码且无溢出', mob.loaded === 19 && mob.scrollW <= mob.innerW + 1, JSON.stringify({ loaded: mob.loaded, scrollW: mob.scrollW }))
await m.click('#tocFab')
await sleep(300)
ok('悬浮按钮打开抽屉', await m.eval(`document.body.classList.contains('toc-open')`))
await m.click('#toc a[href="#ch09"]')
await sleep(500)
const mnav = await mj(`({ open: document.body.classList.contains('toc-open'), top: Math.round(document.querySelector('#ch09').getBoundingClientRect().top) })`)
ok('抽屉跳转后收起并落点', !mnav.open && mnav.top > -60 && mnav.top < 300, JSON.stringify(mnav))
ok('移动端零控制台错误', m.errors.length === 0, JSON.stringify(m.errors.slice(0, 4)))
m.close()

/* ---------- PDF 副本结构检查 ---------- */
let pdf = { pages: 0, bytes: 0, a4: false }
try {
  const buf = readFileSync(join(ROOT, 'docs', 'Resume-Studio-使用说明书.pdf'))
  const doc = await PDFDocument.load(buf)
  pdf = {
    pages: doc.getPageCount(),
    bytes: buf.length,
    a4: doc.getPages().every((p) => {
      const s = p.getSize()
      return Math.round(s.width) === 595 && Math.round(s.height) === 842
    }),
  }
} catch {
  /* 缺失时下面断言失败并提示生成命令 */
}
ok('PDF 副本存在且全 A4 页', pdf.pages >= 10 && pdf.a4, `${(pdf.bytes / 1048576).toFixed(2)} MiB / ${pdf.pages} 页（重新生成：npm run manual）`)

const failed = results.filter((r) => !r.pass)
report('说明书验收结果', results)
console.log(`\n[manual] ${results.length - failed.length}/${results.length} 通过`)
process.exit(failed.length ? 1 : 0)
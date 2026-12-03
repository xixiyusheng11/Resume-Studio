/** 采集简明版使用指南配图：当前版本真实界面（桌面 + 移动） */
import { launch, sleep, withTimeout, report, SHOT_DIR } from './cdp.mjs'
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const URL = process.env.APP_URL || 'http://localhost:4173/'
const OUT = join(SHOT_DIR, '..', 'docs', 'guide-img')
mkdirSync(OUT, { recursive: true })

async function save(client, name, params) {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const r = await withTimeout(client.send('Page.captureScreenshot', { format: 'jpeg', quality: 78, ...params }), 25000, '截图')
      writeFileSync(join(OUT, `${name}.jpg`), Buffer.from(r.data, 'base64'))
      console.log('[shot]', name)
      return true
    } catch (e) {
      console.log(`[warn] ${name} 第 ${attempt + 1} 次失败：${e.message}`)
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
const scrollVisible = (c, expr) => c.eval(`(() => { const s = [...document.querySelectorAll('.editor-column .work-scroll')].find(el => el.clientHeight > 0); ${expr}; return true })()`)
const railScroll = (c, expr) => c.eval(`(() => { const s = document.querySelector('.rail-scroll'); ${expr}; return true })()`)

const c = await launch({ width: 1600, height: 1000 })
process.on('unhandledRejection', (e) => {
  console.error('[fatal]', e)
  process.exit(1)
})
await c.goto(URL, 1600)
await c.eval(`window.__store = document.querySelector('#app').__vue_app__.config.globalProperties.$pinia._s.get('resume'); window.__store.loadSample('agent'); true`)
await sleep(900)

report('控制区组数', await c.eval(`document.querySelectorAll('.design-rail .rail-group').length`))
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
await region(c, 'fig06-summary', '.editor-column')

await tab(c, '模块管理')
await sleep(400)
await region(c, 'fig07-sections', '.editor-column')

await railScroll(c, `s.scrollTop = 0`)
await sleep(300)
await region(c, 'fig08-templates', '.design-rail')

await c.eval(`window.__store.setDesignToken({ showContactLabels: true }); true`)
await railScroll(c, `s.querySelectorAll('.rail-group')[3].scrollIntoView({ block: 'start' })`)
await sleep(500)
await region(c, 'fig09-controls', '.design-rail')

await c.eval(`(() => { [...document.querySelectorAll('.preview-toolbar .el-segmented__item')].find(b => b.innerText.includes('MD 源码')).click(); return true })()`)
await sleep(500)
await region(c, 'fig10-md', '.preview-column')

await c.eval(`(() => { [...document.querySelectorAll('.app-header button')].find(b => b.innerText.trim() === 'DOCX').click(); return true })()`)
await sleep(700)
await full(c, 'fig11-confirm')
await c.eval(`(() => { const b = [...document.querySelectorAll('.export-confirm button')].find(x => x.innerText.trim() === '取消'); b && b.click(); return true })()`)
await sleep(400)

await c.eval(`(() => { [...document.querySelectorAll('.preview-toolbar .el-segmented__item')].find(b => b.innerText.includes('简历预览')).click(); return true })()`)
await tab(c, '数据与备份')
await sleep(500)
await region(c, 'fig12-data', '.editor-column')
c.close()

/* 移动端 */
const m = await launch({ width: 390, height: 844, mobile: true, port: 9412 })
await m.goto(URL, 1600)
await m.eval(`window.__store = document.querySelector('#app').__vue_app__.config.globalProperties.$pinia._s.get('resume'); window.__store.loadSample('agent'); true`)
await sleep(900)
await full(m, 'fig13-mobile')
m.close()

report('配图清单', readdirSync(OUT))
process.exit(0)
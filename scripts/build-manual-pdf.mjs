// 说明书 PDF 副本：headless 打印对「同页多张大图」会死锁（环境限制），
// 因此按章节切成分片（每片 ≤3 张图，已验证可打印），逐片 printToPDF 后用 pdf-lib 合并并加页码。
import { launch, sleep, withTimeout } from './cdp.mjs'
import { readFileSync, writeFileSync, mkdirSync, rmSync, statSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
process.setMaxListeners(40) // 每分片一个 launch，各自挂 exit 清理钩子
const TEMPLATE = join(ROOT, 'docs', 'Resume-Studio-使用说明书.html')
const PDF_OUT = join(ROOT, 'docs', 'Resume-Studio-使用说明书.pdf')
const PART_DIR = join(ROOT, 'docs', '.pdf-parts')

// 分片沿章节边界：每片最多 3 张截图（死锁阈值实测 3 张安全、19 张必挂）
const PARTS = [
  { ids: ['cover', 'ch01', 'ch02'], label: '封面 · 01–02' },
  { ids: ['ch03', 'ch04', 'ch05'], label: '03–05' },
  { ids: ['ch06', 'ch07', 'ch08'], label: '06–08' },
  { ids: ['ch09'], label: '09' },
  { ids: ['ch10'], label: '10' },
  { ids: ['ch11'], label: '11' },
  { ids: ['ch12'], label: '12' },
  { ids: ['ch13'], label: '13' },
  { ids: ['ch14'], label: '14' },
  { ids: ['ch15', 'appA', 'appB', 'footer'], label: '15 · 附录' },
]

export function buildParts() {
  const tpl = readFileSync(TEMPLATE, 'utf8')
  const css = tpl.match(/<style>([\s\S]*?)<\/style>/)[1]
  const cover = tpl.match(/<header class="cover"[\s\S]*?<\/header>/)[0]
  const footer = tpl.match(/<footer class="end">[\s\S]*?<\/footer>/)[0]
  const sections = new Map()
  for (const m of tpl.matchAll(/<section class="ch" id="([a-zA-Z0-9]+)">[\s\S]*?<\/section>/g)) sections.set(m[1], m[0])
  const override = `
main{margin-left:0}
.wrap{max-width:none;padding:0 0 30px}
header.cover{margin:0 0 26px}
.part-head{display:flex;justify-content:space-between;align-items:baseline;font-size:10.5px;letter-spacing:.08em;color:#5b6982;border-bottom:1.5px solid #ddd0b6;padding:0 0 6px;margin:0 0 18px}
.part-head b{color:#1b2f9e;font-size:11.5px}
@media print{.part-head{margin:0 0 12px}}
`
  mkdirSync(PART_DIR, { recursive: true })
  const files = []
  PARTS.forEach((part, i) => {
    const blocks = part.ids
      .map((id) => (id === 'cover' ? cover : id === 'footer' ? footer : sections.get(id)))
      .filter(Boolean)
    if (blocks.length !== part.ids.length) throw new Error(`分片 ${i + 1} 缺少章节块`)
    const head = i === 0 ? '' : `<div class="part-head"><b>Resume Studio 使用说明书</b><span>${part.label}</span></div>`
    const html = `<!doctype html><html lang="zh-CN"><head><meta charset="UTF-8"/><title>Resume Studio 使用说明书 · ${part.label}</title><style>${css}${override}</style></head><body><main><div class="wrap">${head}${blocks.join('\n')}</div></main><script>document.querySelectorAll('details.faq').forEach(function(d){d.open=true})</script></body></html>`
    const file = join(PART_DIR, `part-${String(i + 1).padStart(2, '0')}.html`)
    writeFileSync(file, html)
    files.push(file)
  })
  return files
}

export async function buildManualPdf(log = console.log) {
  const files = buildParts()
  const buffers = []
  for (let i = 0; i < files.length; i++) {
    /* 每片独立浏览器：同一渲染进程连续多次 printToPDF 后会退化挂死 */
    const c = await launch({ port: 9540 + i, width: 1200, height: 900 })
    try {
      await c.goto(pathToFileURL(files[i]).href, 900)
      await c.eval(`(async () => { await Promise.all([...document.querySelectorAll('img')].map((im) => im.decode().catch(() => {}))); return true; })()`, { awaitPromise: true })
      const figs = await c.eval(`document.querySelectorAll('figure.fig img').length`)
      const r = await withTimeout(
        c.send('Page.printToPDF', { preferCSSPageSize: true, printBackground: true, transferMode: 'ReturnAsBase64' }),
        80000,
        `分片 ${i + 1} 打印`
      )
      const buf = Buffer.from(r.data, 'base64')
      const pd = await PDFDocument.load(buf)
      buffers.push(buf)
      log(`[pdf] 分片 ${i + 1}/${files.length}（${PARTS[i].label}，${figs} 图）→ ${pd.getPageCount()} 页`)
    } finally {
      c.close()
    }
  }
  const merged = await PDFDocument.create()
  for (const buf of buffers) {
    const doc = await PDFDocument.load(buf)
    const pages = await merged.copyPages(doc, doc.getPageIndices())
    pages.forEach((p) => merged.addPage(p))
  }
  const font = await merged.embedFont(StandardFonts.Helvetica)
  const total = merged.getPageCount()
  merged.getPages().forEach((page, i) => {
    const { width } = page.getSize()
    const text = `${i + 1} / ${total}`
    const w = font.widthOfTextAtSize(text, 8.5)
    page.drawText(text, { x: (width - w) / 2, y: 16, size: 8.5, font, color: rgb(0.36, 0.41, 0.51) })
  })
  writeFileSync(PDF_OUT, await merged.save())
  rmSync(PART_DIR, { recursive: true, force: true })
  const bytes = statSync(PDF_OUT).size
  log(`[pdf] 合并完成：${PDF_OUT}（${total} 页 / ${(bytes / 1048576).toFixed(2)} MiB）`)
  return { pdfPath: PDF_OUT, pages: total, bytes }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  buildManualPdf().then(
    (r) => {
      console.log('[pdf] OK', JSON.stringify(r))
      process.exit(0)
    },
    (e) => {
      console.error('[pdf] FAIL', e)
      process.exit(1)
    }
  )
}
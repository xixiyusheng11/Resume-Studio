// 将 docs/manual.template.html 中的 %%FIGxx%% 占位替换为 base64 内联截图，产出单文件说明书
import { readFileSync, writeFileSync, statSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const IMG = join(ROOT, 'docs', 'img')
const MAP = {
  FIG01: 'fig01-overview.jpg',
  FIG02: 'fig02-basic.jpg',
  FIG03: 'fig03-career.jpg',
  FIG04: 'fig04-tech.jpg',
  FIG05: 'fig05-experience.jpg',
  FIG06: 'fig06-skill.jpg',
  FIG07: 'fig07-sections.jpg',
  FIG08: 'fig08-templates.jpg',
  FIG09: 'fig09-controls.jpg',
  FIG10: 'fig10-styles.jpg',
  FIG11: 'fig11-mdsource.jpg',
  FIG12: 'fig12-preview.jpg',
  FIG13: 'fig13-confirm.jpg',
  FIG14: 'fig14-undo.jpg',
  FIG15: 'fig15-collapsed.jpg',
  FIG16: 'fig16-drawer.jpg',
  FIG17: 'fig17-mobile-top.jpg',
  FIG18: 'fig18-mobile-preview.jpg',
  FIG19: 'fig19-mobile-rail.jpg',
}

let html = readFileSync(join(ROOT, 'docs', 'manual.template.html'), 'utf8')
let total = 0
for (const [token, file] of Object.entries(MAP)) {
  const buf = readFileSync(join(IMG, file))
  total += buf.length
  const uri = `data:image/jpeg;base64,${buf.toString('base64')}`
  const needle = `%%${token}%%`
  if (!html.includes(needle)) throw new Error(`模板缺少占位 ${needle}`)
  html = html.split(needle).join(uri)
}
if (/%%FIG\d+%%/.test(html)) throw new Error('仍有未替换的图片占位')
const out = join(ROOT, 'docs', 'Resume-Studio-使用说明书.html')
writeFileSync(out, html)
console.log(`[manual] 内联 ${Object.keys(MAP).length} 张图（原始 ${(total / 1048576).toFixed(2)} MiB）`)
console.log(`[manual] 输出 ${out}（${(statSync(out).size / 1048576).toFixed(2)} MiB）`)
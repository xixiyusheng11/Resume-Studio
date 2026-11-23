import { ref } from 'vue'
import type { ResumeDoc } from './documentTypes'
import { buildMarkdown, type MarkdownOptions } from './markdownBuilder'
import { buildPlainText } from './plainTextBuilder'
import { downloadBlob, downloadText, resumeFileName } from '@/utils/download'

export type ExportKind = 'md' | 'pdf' | 'docx' | 'json' | 'txt'

/** Markdown 导出（同步，无重依赖） */
export function exportMarkdown(doc: ResumeDoc, options: MarkdownOptions = {}): string {
  const md = buildMarkdown(doc, options)
  downloadText(md, resumeFileName(doc.name, doc.headline, 'md'))
  return md
}

/** 纯文本导出：粘贴进网申表单用 */
export function exportPlainText(doc: ResumeDoc): void {
  downloadText(buildPlainText(doc), resumeFileName(doc.name, doc.headline, 'txt'), 'text/plain;charset=utf-8')
}

/** JSON 数据导出（可再导入，便于备份与迁移到后端） */
export function exportJson(json: string, name: string): void {
  downloadText(json, `${(name || 'resume').replace(/\s+/g, '')}-简历数据.json`, 'application/json;charset=utf-8')
}

/**
 * DOCX 导出。docx 包只在真正导出时才加载，避免拖慢首屏。
 * A4 与预览同字号/行高，便于 HR 系统二次编辑。
 */
export async function exportDocx(doc: ResumeDoc): Promise<void> {
  const { buildDocxBlob } = await import('./docxBuilder')
  const blob = await buildDocxBlob(doc)
  downloadBlob(blob, resumeFileName(doc.name, doc.headline, 'docx'))
}

/**
 * PDF 导出：html-to-image 把离屏 A4 节点按浏览器原生排版光栅化（计算样式内联进 SVG foreignObject），
 * 再用 jsPDF 按 A4 切页。相比 html2canvas 系方案，边框、圆角、小字号徽章的文字位置与屏幕完全一致。
 * 切页时优先落在条目 / 要点 / 章节的边界上，避免把一条经历拦腰截断。
 * 注意：图片型 PDF，文字不可选中；正式投递建议用浏览器打印路径。
 */
export async function exportPdf(el: HTMLElement, doc: ResumeDoc): Promise<{ pages: number }> {
  const [{ toCanvas }, { jsPDF }] = await Promise.all([import('html-to-image'), import('jspdf')])
  const filename = resumeFileName(doc.name, doc.headline, 'pdf')

  const width = el.offsetWidth
  const height = el.scrollHeight
  const canvas = await toCanvas(el, {
    pixelRatio: 2,
    width,
    height,
    backgroundColor: '#ffffff',
    style: { transform: 'none', margin: '0' }
  })

  const pxPerMm = canvas.width / 210
  const pageH = Math.round(297 * pxPerMm)
  const ratio = canvas.width / width
  const top = el.getBoundingClientRect().top
  const breaks = Array.from(
    el.querySelectorAll<HTMLElement>('.rp-section, .rp-entry, .rp-bullet, .rp-tech-group, .rp-tags, .rp-header')
  )
    .map((node) => Math.round((node.getBoundingClientRect().top - top) * ratio))
    .filter((y) => y > 0)
    .sort((a, b) => a - b)

  const pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait', compress: true })
  let y = 0
  let pages = 0
  while (y < canvas.height - 2) {
    const ideal = Math.min(y + pageH, canvas.height)
    let end = ideal
    if (ideal < canvas.height) {
      const safe = breaks.filter((b) => b > y + pageH * 0.62 && b <= ideal)
      if (safe.length) end = safe[safe.length - 1]
    }
    if (end <= y) end = ideal
    const sliceH = end - y
    const slice = document.createElement('canvas')
    slice.width = canvas.width
    slice.height = sliceH
    const ctx = slice.getContext('2d')
    if (!ctx) throw new Error('当前浏览器不支持 Canvas 导出，请改用「打印为 PDF」')
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, slice.width, slice.height)
    ctx.drawImage(canvas, 0, y, canvas.width, sliceH, 0, 0, canvas.width, sliceH)
    if (pages > 0) pdf.addPage()
    pdf.addImage(slice.toDataURL('image/jpeg', 0.95), 'JPEG', 0, 0, 210, sliceH / pxPerMm)
    pages += 1
    y = end
  }

  pdf.save(filename)
  return { pages }
}

/** 读取 File 文本 */
export function readFileText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsText(file, 'utf-8')
  })
}

export function useExport() {
  const busy = ref<ExportKind | null>(null)

  async function run<T>(kind: ExportKind, task: () => Promise<T> | T): Promise<T | undefined> {
    busy.value = kind
    try {
      return await task()
    } finally {
      busy.value = null
    }
  }

  return { busy, run }
}

import type { ResumeDoc } from './documentTypes'

/**
 * 纯文本版本：不依赖 docx 包，单独成模块以便按需加载。
 * 用途是粘贴进网申表单 / 内推系统输入框（这些场景常常只接受纯文本）。
 */
export function buildPlainText(doc: ResumeDoc): string {
  const lines: string[] = [doc.name]
  if (doc.headline) lines.push(doc.headline)
  if (doc.contactLine) lines.push(doc.contactLine.replace(/\s+/g, ' '))
  lines.push('')

  for (const section of doc.sections) {
    lines.push(`【${section.title}】`)
    if (section.kind === 'skills') {
      for (const g of section.techGroups ?? []) {
        lines.push(`- ${g.category.label}：${g.items.map((i) => `${i.name}（${i.proficiency}）`).join('、')}`)
      }
      for (const entry of section.entries) if (entry.text) lines.push(`- ${entry.text}`)
      if (section.tags?.length) lines.push(`关键词：${section.tags.join(' / ')}`)
      lines.push('')
      continue
    }
    if (section.kind === 'lines') {
      for (const entry of section.entries) {
        if (entry.text) lines.push(`- ${entry.text}`)
        for (const b of entry.bullets ?? []) lines.push(`  - ${b}`)
      }
      lines.push('')
      continue
    }
    for (const entry of section.entries) {
      const head = [entry.title, entry.subtitle, entry.period].filter(Boolean).join(' ')
      if (head) lines.push(head)
      if (entry.text) lines.push(entry.text)
      if (entry.tags?.length) lines.push(`技术栈：${entry.tags.join(' / ')}`)
      for (const b of entry.bullets ?? []) lines.push(`  - ${b}`)
      if (entry.link) lines.push(`链接：${entry.link}`)
    }
    lines.push('')
  }

  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n'
}

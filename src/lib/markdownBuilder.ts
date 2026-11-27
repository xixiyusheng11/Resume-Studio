import type { ResumeDoc, DocSection } from './documentTypes'

export interface MarkdownOptions {
  /** 是否把证件照以 dataURL 内联进 Markdown（文件会变大，默认关闭） */
  includePhoto?: boolean
}

function bullet(line: string): string {
  return `- ${line}`
}

function sectionToMd(section: DocSection): string {
  const lines: string[] = [`## ${section.title}`, '']

  if (section.kind === 'text') {
    const text = section.entries.map((e) => e.text || '').join('\n\n')
    lines.push(text, '')
    return lines.join('\n')
  }

  if (section.kind === 'skills') {
    for (const g of section.techGroups || []) {
      lines.push(bullet(`**${g.category.label}**：${g.items.map((i) => `${i.name}（${i.proficiency}）`).join('、')}`))
    }
    for (const entry of section.entries) {
      if (entry.text) lines.push(bullet(entry.text))
    }
    if (section.tags && section.tags.length) {
      lines.push('', `**关键词**：${section.tags.map((t) => `\`${t}\``).join(' ')}`)
    }
    lines.push('')
    return lines.join('\n')
  }

  if (section.kind === 'lines') {
    for (const entry of section.entries) {
      if (entry.text) lines.push(bullet(entry.text))
      for (const b of entry.bullets ?? []) lines.push(bullet(b))
    }
    lines.push('')
    return lines.join('\n')
  }

  for (const entry of section.entries) {
    const head = [entry.title, entry.subtitle].filter(Boolean).join(' · ')
    lines.push(`### ${head}${entry.period ? `  \`[${entry.period}]\`` : ''}`)
    if (entry.text) lines.push('', entry.text)
    if (entry.tags && entry.tags.length) {
      lines.push('', `**技术栈**：${entry.tags.map((t) => `\`${t}\``).join(' ')}`)
    }
    if (entry.bullets && entry.bullets.length) {
      lines.push('')
      entry.bullets.forEach((b) => lines.push(bullet(b)))
    }
    if (entry.link) lines.push('', `**链接**：${entry.link}`)
    lines.push('')
  }
  return lines.join('\n')
}

/**
 * 简历 -> 标准 Markdown。
 * 结构与预览保持一致：一级标题为姓名，二级标题为章节，条目用三级标题。
 */
export function buildMarkdown(doc: ResumeDoc, options: MarkdownOptions = {}): string {
  const out: string[] = []
  out.push(`# ${doc.name}`)
  if (doc.headline) out.push('', `**${doc.headline}${doc.years ? ` ｜ ${doc.years}` : ''}**`)

  if (doc.contacts.length) out.push('', doc.contacts.map((c) => `${c.label}：${c.value}`).join(' ｜ '))
  if (options.includePhoto && doc.photo) out.push('', `![证件照](${doc.photo})`)

  out.push('')
  out.push('---', '')

  for (const section of doc.sections) out.push(sectionToMd(section))

  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n'
}

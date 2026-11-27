import {
  AlignmentType,
  BorderStyle,
  Document,
  ImageRun,
  Packer,
  Paragraph,
  ShadingType,
  TabStopType,
  TextRun,
  type IParagraphOptions
} from 'docx'
import type { DocSection, ResumeDoc } from './documentTypes'
import type { DesignTokens } from '@/types/design'
import { FONT_STACKS } from '@/utils/design'
import { mixHex } from '@/utils/color'
import { dataUrlToUint8Array, imageFormatFromDataUrl } from '@/utils/image'

const MM = 56.7 // 1mm ≈ 56.7 twips
const PX_PER_MM = 96 / 25.4

function hex(color: string): string {
  return (color || '#000000').replace('#', '')
}

const GLYPH: Record<DesignTokens['bulletGlyph'], string> = {
  dot: '•',
  dash: '–',
  square: '▪',
  chevron: '›',
  arrow: '→',
  star: '★',
  none: ''
}

interface Ctx {
  doc: ResumeDoc
  d: DesignTokens
  size: number
  line: number
  bodyFont: string
  headFont: string
  theme: string
  accent: string
  ink: string
  muted: string
  soft: string
  tracking: number
}

function makeCtx(doc: ResumeDoc): Ctx {
  const d = doc.design
  return {
    doc,
    d,
    size: Math.round(d.fontSize * 2),
    line: Math.round(d.lineHeight * 240),
    bodyFont: FONT_STACKS[d.fontBody].word,
    headFont: FONT_STACKS[d.fontHeading].word,
    theme: hex(d.themeColor),
    accent: hex(d.accentColor),
    ink: hex(d.inkColor),
    muted: hex(d.mutedColor),
    soft: hex(mixHex(d.themeColor, d.paperColor, 0.12)),
    tracking: Math.round(d.letterSpacing * d.fontSize * 20)
  }
}

function run(ctx: Ctx, text: string, extra: Record<string, unknown> = {}): TextRun {
  return new TextRun({
    text,
    size: ctx.size,
    font: ctx.bodyFont,
    color: ctx.ink,
    ...(ctx.tracking ? { characterSpacing: ctx.tracking } : {}),
    ...extra
  } as never)
}

/** 章节标题：与纸张引擎同一套标题样式 + 分隔线语义 */
function sectionHeading(ctx: Ctx, title: string, index: number): Paragraph {
  const { d } = ctx
  const numbered = d.sectionNumbering || d.titleStyle === 'numbered'
  const text = numbered ? `${String(index + 1).padStart(2, '0')}  ${title}` : title
  const color = d.titleStyle === 'caps' ? ctx.ink : ctx.theme

  const border: Record<string, unknown> = {}
  if (d.divider !== 'none') {
    const style =
      d.divider === 'dashed'
        ? BorderStyle.DASHED
        : d.divider === 'double'
          ? BorderStyle.DOUBLE
          : BorderStyle.SINGLE
    const size = d.divider === 'thick' ? 18 : d.divider === 'gradient' ? 12 : 6
    border.bottom = { color: ctx.theme, size, style, space: 2 }
  }
  if (d.titleStyle === 'bar') {
    border.left = { color: ctx.theme, size: 18, style: BorderStyle.SINGLE, space: 6 }
  }

  return new Paragraph({
    spacing: { before: Math.round(d.sectionGap * ctx.size * 10), after: 80 },
    indent: d.titleStyle === 'bar' ? { left: 120 } : undefined,
    shading:
      d.titleStyle === 'boxed'
        ? { type: ShadingType.CLEAR, fill: ctx.soft, color: 'auto' }
        : undefined,
    border: border as never,
    children: [
      new TextRun({
        text: d.titleStyle === 'caps' ? text.toUpperCase() : text,
        bold: true,
        size: Math.round(ctx.size * 1.12),
        font: ctx.headFont,
        color,
        characterSpacing: d.titleStyle === 'caps' ? 40 : ctx.tracking
      } as never)
    ]
  })
}

function entryHeading(ctx: Ctx, entry: { title?: string; subtitle?: string; period?: string }, first: boolean): Paragraph[] {
  const { d } = ctx
  const title = [entry.title, entry.subtitle].filter(Boolean).join(' · ')
  const head = new Paragraph({
    spacing: { before: first ? 60 : Math.round(d.entryGap * ctx.size * 10), after: 40 },
    border:
      d.entryRule && !first
        ? ({ top: { color: hex(mixHex(d.inkColor, d.paperColor, 0.16)), size: 4, style: BorderStyle.SINGLE, space: 4 } } as never)
        : undefined,
    tabStops: d.dateLayout === 'right' ? [{ type: TabStopType.RIGHT, position: 9600 }] : undefined,
    children: [
      run(ctx, title, { bold: true, font: ctx.headFont }),
      ...(entry.period && (d.dateLayout === 'right' || d.dateLayout === 'inline')
        ? [
            run(ctx, d.dateLayout === 'right' ? `\t${entry.period}` : `  （${entry.period}）`, {
              color: ctx.muted,
              size: Math.round(ctx.size * 0.92)
            })
          ]
        : [])
    ]
  })
  const out = [head]
  if (entry.period && d.dateLayout === 'stacked') {
    out.push(
      new Paragraph({
        spacing: { after: 30 },
        children: [run(ctx, entry.period, { color: ctx.muted, size: Math.round(ctx.size * 0.92) })]
      })
    )
  }
  if (entry.period && d.dateLayout === 'badge') {
    out.push(
      new Paragraph({
        spacing: { after: 40 },
        children: [
          run(ctx, ` ${entry.period} `, {
            color: ctx.theme,
            bold: true,
            size: Math.round(ctx.size * 0.9),
            shading: { type: ShadingType.CLEAR, fill: ctx.soft, color: 'auto' }
          })
        ]
      })
    )
  }
  return out
}

function bodyParagraph(ctx: Ctx, text: string): Paragraph {
  return new Paragraph({
    spacing: { after: 60, line: ctx.line },
    children: [run(ctx, text)]
  })
}

/** 要点：用与预览一致的符号，而不是 Word 默认圆点 */
function bulletParagraph(ctx: Ctx, text: string): Paragraph {
  const glyph = GLYPH[ctx.d.bulletGlyph]
  return new Paragraph({
    spacing: { after: 30, line: ctx.line },
    indent: glyph ? { left: 260, hanging: 200 } : { left: 60 },
    children: glyph
      ? [run(ctx, `${glyph} `, { color: ctx.theme, bold: true }), run(ctx, text)]
      : [run(ctx, text)]
  })
}

function tagLine(ctx: Ctx, label: string, tags: string[]): Paragraph {
  const solid = ctx.d.tagStyle === 'solid'
  const joiner = ctx.d.tagStyle === 'plain' ? '、' : ' / '
  return new Paragraph({
    spacing: { after: 50, line: ctx.line },
    children: [
      run(ctx, `${label}：`, { bold: true, color: ctx.theme }),
      run(ctx, tags.join(joiner), solid ? { color: ctx.theme, bold: true } : {})
    ]
  })
}

function skillsToDocx(ctx: Ctx, section: DocSection): Paragraph[] {
  const out: Paragraph[] = []
  const groups = section.techGroups ?? []
  const mode = ctx.d.skillDisplay

  if (mode === 'tags') {
    const all = groups.flatMap((g) => g.items.map((i) => `${i.name}（${i.proficiency}）`))
    if (all.length) out.push(tagLine(ctx, '技能', all))
  } else {
    for (const g of groups) {
      out.push(tagLine(ctx, g.category.label, g.items.map((i) => `${i.name}（${i.proficiency}）`)))
    }
  }
  for (const entry of section.entries) if (entry.text) out.push(bulletParagraph(ctx, entry.text))
  if (section.tags?.length) out.push(tagLine(ctx, '关键词', section.tags))
  return out
}

function sectionToDocx(ctx: Ctx, section: DocSection, index: number): Paragraph[] {
  const out: Paragraph[] = [sectionHeading(ctx, section.title, index)]

  if (section.kind === 'text') {
    for (const entry of section.entries) if (entry.text) out.push(bodyParagraph(ctx, entry.text))
    return out
  }

  if (section.kind === 'skills') return [...out, ...skillsToDocx(ctx, section)]

  if (section.kind === 'lines') {
    for (const entry of section.entries) {
      if (entry.text) out.push(bulletParagraph(ctx, entry.text))
      for (const b of entry.bullets ?? []) out.push(bulletParagraph(ctx, b))
    }
    return out
  }

  section.entries.forEach((entry, i) => {
    out.push(...entryHeading(ctx, entry, i === 0))
    if (entry.text) out.push(bodyParagraph(ctx, entry.text))
    if (entry.tags?.length) out.push(tagLine(ctx, '技术栈', entry.tags))
    for (const b of entry.bullets ?? []) out.push(bulletParagraph(ctx, b))
    if (entry.link) out.push(bodyParagraph(ctx, entry.link))
  })
  return out
}

/**
 * 简历文档模型 -> .docx。
 * 与预览共用同一份排版令牌：字体、字号、行高、主题色、标题样式、要点符号、日期间距都保持一致，
 * A4 页面 + 可配置页边距，方便 HR 系统二次编辑。
 */
export async function buildDocxBlob(doc: ResumeDoc): Promise<Blob> {
  const ctx = makeCtx(doc)
  const { d } = ctx
  const children: Paragraph[] = []
  const centered = d.headerStyle === 'centered'
  const nameColor = d.nameColorMode === 'theme' ? ctx.theme : d.nameColorMode === 'accent' ? ctx.accent : ctx.ink
  const nameText = d.nameUppercase ? doc.name.toUpperCase() : doc.name

  if (doc.photo) {
    const px = Math.round(d.photoSize * PX_PER_MM)
    const ph = Math.round(px * (doc.photoShape === 'circle' ? 1 : doc.photoAspect || 1))
    const opts: IParagraphOptions = {
      alignment: d.photoPosition === 'header-left' ? AlignmentType.LEFT : AlignmentType.RIGHT,
      spacing: { after: 60 },
      children: [
        new ImageRun({
          type: imageFormatFromDataUrl(doc.photo),
          data: dataUrlToUint8Array(doc.photo),
          transformation: { width: px, height: ph }
        } as never)
      ]
    }
    children.push(new Paragraph(opts))
  }

  children.push(
    new Paragraph({
      alignment: centered ? AlignmentType.CENTER : AlignmentType.LEFT,
      spacing: { after: 40 },
      border:
        d.headerStyle === 'rule'
          ? ({ bottom: { color: ctx.theme, size: 12, style: BorderStyle.SINGLE, space: 4 } } as never)
          : undefined,
      shading:
        d.headerStyle === 'band'
          ? { type: ShadingType.CLEAR, fill: ctx.theme, color: 'auto' }
          : undefined,
      children: [
        new TextRun({
          text: nameText,
          bold: true,
          size: Math.round(d.fontSize * d.nameScale * 2),
          font: ctx.headFont,
          color: d.headerStyle === 'band' ? 'FFFFFF' : nameColor,
          characterSpacing: ctx.tracking
        } as never)
      ]
    })
  )

  if (doc.headline) {
    children.push(
      new Paragraph({
        alignment: centered ? AlignmentType.CENTER : AlignmentType.LEFT,
        spacing: { after: 40 },
        children: [
          run(ctx, doc.headline, { bold: true, font: ctx.headFont, color: ctx.theme }),
          ...(doc.years ? [run(ctx, ` ｜ ${doc.years}`, { color: ctx.muted, size: Math.round(ctx.size * 0.92) })] : [])
        ]
      })
    )
  }

  if (doc.contacts.length) {
    const withLabels = doc.contacts.some((c) => c.showLabel)
    const text = withLabels
      ? doc.contacts.map((c) => (c.showLabel ? `${c.label}：${c.value}` : c.value)).join('  |  ')
      : doc.contactLine
    if (d.contactLayout === 'stacked') {
      for (const c of doc.contacts) {
        children.push(
          new Paragraph({
            alignment: centered ? AlignmentType.CENTER : AlignmentType.LEFT,
            spacing: { after: 20 },
            children: [run(ctx, c.showLabel ? `${c.label}：${c.value}` : c.value, { color: ctx.muted })]
          })
        )
      }
    } else {
      children.push(
        new Paragraph({
          alignment: centered ? AlignmentType.CENTER : AlignmentType.LEFT,
          spacing: { after: 80 },
          children: [run(ctx, text, { color: ctx.muted })]
        })
      )
    }
  }

  doc.sections.forEach((section, i) => children.push(...sectionToDocx(ctx, section, i)))

  // 侧栏 / 通栏版式在 Word 里退化为单栏，页边距不能为 0，否则文字贴边
  const sideLike = d.layout === 'sidebar-left' || d.layout === 'sidebar-right' || d.layout === 'banner'
  const margin = Math.max(sideLike ? 14 : 10, d.margin) * MM

  const document = new Document({
    creator: 'Resume Studio',
    title: `${doc.name} 的简历`,
    description: '由 Resume Studio 简历工作台导出',
    styles: {
      default: {
        document: {
          run: { font: ctx.bodyFont, size: ctx.size, color: ctx.ink },
          paragraph: { spacing: { line: ctx.line } }
        }
      }
    },
    sections: [
      {
        properties: {
          page: {
            size: { width: 11906, height: 16838 }, // A4
            margin: { top: margin, bottom: margin, left: margin, right: margin }
          }
        },
        children
      }
    ]
  })

  return Packer.toBlob(document)
}
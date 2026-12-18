import type { ResumeData, SectionKey, CustomSection } from '@/types/resume'
import { TECH_BY_CATEGORY, TECH_CATEGORIES } from '@/data/techCatalog'
import type { SelectedTech } from '@/types/resume'
import { DESIGN_INDEX } from '@/data/designs'
import { resolveDesign } from '@/utils/design'
import type { DocEntry, DocSection, ResumeDoc } from './documentTypes'

export type { DocSection, ResumeDoc } from './documentTypes'

/** 标准章节标题，便于 ATS 与 HR 快速定位（用户可在控制区改名） */
export const SECTION_TITLES: Record<SectionKey, string> = {
  summary: '自我评价',
  skills: '专业技能',
  experience: '工作 / 实习经历',
  projects: '项目经历',
  education: '教育背景',
  awards: '荣誉奖项'
}

export function isCustomSectionId(key: string): boolean {
  return key.startsWith('custom:')
}

/** 模块标题：用户改名优先，其次内置标准标题，自定义模块用自身标题 */
export function sectionTitle(data: ResumeData, key: string): string {
  const renamed = data.meta.titles?.[key]
  if (renamed && renamed.trim()) return renamed.trim()
  if (key in SECTION_TITLES) return SECTION_TITLES[key as SectionKey]
  const custom = data.customSections.find((s) => s.id === key)
  return custom?.title?.trim() || '自定义模块'
}

function period(start: string, end: string): string {
  if (!start && !end) return ''
  return `${start || '——'} – ${end || '至今'}`
}

function splitBullets(raw: string | string[] | undefined): string[] {
  if (!raw) return []
  const arr = Array.isArray(raw) ? raw : raw.split(/\r?\n/)
  // 只剔除空白行：行首 / 行内 / 行尾的空格原样保留，与 MD 源码所见即所得
  return arr.filter((s) => s.trim().length > 0)
}

/** 新增但未填写的空行不应该出现在简历里（也不该占一个章节） */
function hasContent(entry: DocEntry): boolean {
  return Boolean(
    entry.text?.trim() ||
      entry.title?.trim() ||
      entry.subtitle?.trim() ||
      entry.period?.trim() ||
      (entry.bullets && entry.bullets.length > 0) ||
      (entry.tags && entry.tags.length > 0)
  )
}

/**
 * 技术栈按分类聚合，供模板分组展示。
 * items 同时包含目录内条目与导入 JSON 带来的自定义名称，渲染端不必再兜底。
 */
export function groupTechs(techs: SelectedTech[]) {
  const byName = new Map(techs.map((t) => [t.name, t]))
  return TECH_CATEGORIES.map((cat) => {
    const catalogued = (TECH_BY_CATEGORY[cat.id] || [])
      .filter((t) => byName.has(t.name))
      .map((t) => byName.get(t.name)!)
    const raw = techs.filter((t) => t.category === cat.id)
    const known = new Set(catalogued.map((t) => t.name))
    const extra = raw.filter((t) => !known.has(t.name))
    return { category: cat, items: [...catalogued, ...extra], raw }
  }).filter((g) => g.items.length > 0)
}

/**
 * 章节是否还有可渲染的内容。
 * 技能节的正文不只是描述句：只勾选了技术栈、还没生成描述时，分组与关键词标签同样要留在简历里。
 */
function sectionHasPayload(section: DocSection): boolean {
  return (
    section.entries.length > 0 ||
    (section.techGroups?.length ?? 0) > 0 ||
    (section.tags?.length ?? 0) > 0
  )
}

function customToSection(data: ResumeData, custom: CustomSection): DocSection {
  const entries: DocEntry[] =
    custom.kind === 'list'
      ? custom.items
          .map((item) => {
            const label = [item.title, item.detail].filter(Boolean).join('：')
            return { text: label || item.detail || item.title }
          })
          .filter((e) => !!e.text?.trim())
      : custom.items.map((item) => ({
          title: item.title,
          subtitle: item.subtitle,
          period: item.period,
          text: item.detail,
          bullets: splitBullets(item.bullets)
        }))
  return {
    key: custom.id,
    title: sectionTitle(data, custom.id),
    kind: custom.kind === 'list' ? 'lines' : 'entry',
    entries,
    custom: true
  }
}

/**
 * 简历 -> 文档模型。
 * 所有渲染出口（纸张引擎、Markdown、纯文本、DOCX）都消费这个结构，因此「所见即所得」在导出时成立。
 */
export function buildDocument(resume: ResumeData): ResumeDoc {
  const design = resolveDesign(resume.meta, DESIGN_INDEX)
  const fields = resume.meta.fields ?? ({} as ResumeData['meta']['fields'])
  const visible = (key: keyof typeof fields) => fields[key] !== false

  const contacts = [
    { key: 'phone' as const, label: '电话', value: resume.basic.phone, show: visible('phone') },
    { key: 'email' as const, label: '邮箱', value: resume.basic.email, show: visible('email') },
    { key: 'city' as const, label: '城市', value: resume.basic.city, show: visible('city') },
    { key: 'jobStatus' as const, label: '求职状态', value: resume.basic.jobStatus, show: visible('jobStatus') },
    { key: 'expectedSalary' as const, label: '期望薪资', value: resume.basic.expectedSalary, show: visible('expectedSalary') },
    { key: 'website' as const, label: '个人网站', value: resume.basic.website, show: visible('website') },
    { key: 'github' as const, label: 'GitHub', value: resume.basic.github, show: visible('github') }
  ]
    .filter((c) => c.show && !!c.value)
    .map(({ key, label, value }) => ({
      label,
      value,
      showLabel: design.showContactLabels && design.contactLabelFields[key] !== false
    }))

  const techGroups = groupTechs(resume.techs)
  const skillTagLabels = resume.skillTags.map((t) => t.label).filter(Boolean)

  const pool: Record<string, DocSection> = {
    summary: {
      key: 'summary',
      title: sectionTitle(resume, 'summary'),
      kind: 'text',
      entries: resume.summary ? [{ text: resume.summary }] : []
    },
    skills: {
      key: 'skills',
      title: sectionTitle(resume, 'skills'),
      kind: 'skills',
      entries: resume.skillLines.map((l) => ({ text: l.text })),
      techGroups,
      tags: skillTagLabels
    },
    experience: {
      key: 'experience',
      title: sectionTitle(resume, 'experience'),
      kind: 'entry',
      entries: resume.experiences.map((e) => ({
        title: e.company,
        subtitle: e.role,
        period: period(e.startDate, e.endDate),
        bullets: splitBullets(e.bullets)
      }))
    },
    projects: {
      key: 'projects',
      title: sectionTitle(resume, 'projects'),
      kind: 'entry',
      entries: resume.projects.map((p) => ({
        title: p.name,
        subtitle: p.role,
        period: period(p.startDate, p.endDate),
        tags: p.techStack ? p.techStack.split(/[,，、/|]+/).map((s) => s.trim()).filter(Boolean) : [],
        text: p.description,
        bullets: splitBullets(p.highlights),
        link: p.link
      }))
    },
    education: {
      key: 'education',
      title: sectionTitle(resume, 'education'),
      kind: 'entry',
      entries: resume.educations.map((ed) => ({
        title: ed.school,
        subtitle: [ed.degree, ed.major].filter(Boolean).join(' · '),
        period: period(ed.startDate, ed.endDate),
        text: ed.detail
      }))
    },
    awards: {
      key: 'awards',
      title: sectionTitle(resume, 'awards'),
      kind: 'entry',
      entries: resume.awards.map((a) => ({
        title: a.name,
        subtitle: a.issuer,
        period: a.date
      }))
    }
  }

  for (const custom of resume.customSections) {
    pool[custom.id] = customToSection(resume, custom)
  }

  const hidden = new Set(resume.meta.hidden ?? [])
  const sections = resume.meta.sectionOrder
    .map((key) => {
      if (hidden.has(key)) return null
      const section = pool[key]
      if (!section) return null
      const entries = section.entries.filter(hasContent)
      return entries.length === section.entries.length ? section : { ...section, entries }
    })
    .filter((s): s is DocSection => !!s && sectionHasPayload(s))

  const showPhoto = design.photoShow && visible('photo') && design.photoPosition !== 'none'
  const name = resume.basic.name || '（姓名）'

  return {
    name,
    initials: name.replace(/[（）()]/g, '').trim().slice(0, 1) || 'R',
    headline: resume.basic.jobIntention || '',
    contacts,
    contactLine: contacts.map((c) => c.value).join('  |  '),
    years: visible('years') ? resume.basic.yearsOfExperience : '',
    photo: showPhoto ? resume.basic.photo : null,
    photoShape: resume.basic.photoShape === 'circle' ? 'circle' : design.photoShape,
    photoAspect: resume.basic.photoShape === 'circle' ? 1 : resume.basic.photoAspect ?? 1,
    summary: resume.summary,
    sections,
    skillLines: resume.skillLines.map((l) => l.text),
    skillTags: skillTagLabels,
    techGroups,
    design,
    meta: resume.meta
  }
}
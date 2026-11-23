import type {
  AwardItem,
  BasicInfo,
  CustomSection,
  CustomSectionItem,
  Degree,
  EducationItem,
  ExperienceItem,
  JobStatus,
  Proficiency,
  ProjectItem,
  ResumeData,
  SelectedTech,
  SkillLine,
  SkillTag
} from '@/types/resume'
import { PROFICIENCIES } from '@/types/resume'
import { TECH_CATEGORIES, findTech } from '@/data/techCatalog'
import { uid } from '@/utils/id'
import { SECTION_TITLES, sectionTitle } from './documentModel'

const DEGREES: Degree[] = ['大专', '本科', '硕士', '博士', '高中/中专']
const JOB_STATUSES: JobStatus[] = ['应届毕业生', '在职-考虑机会', '离职-随时到岗', '实习可转正', '暂不看机会']

export interface MarkdownApplyPlan {
  basic: Partial<BasicInfo>
  summary: string
  techs: SelectedTech[]
  skillTags: SkillTag[]
  skillLines: SkillLine[]
  educations: EducationItem[]
  experiences: ExperienceItem[]
  projects: ProjectItem[]
  awards: AwardItem[]
  customSections: CustomSection[]
  /** MD 中出现的模块 key，按出现顺序 */
  sectionOrder: string[]
  /** 内置模块标题与标准标题不一致时记录的改名 */
  titles: Record<string, string>
  warnings: string[]
}

interface RawEntry {
  title: string
  subtitle: string
  period: string
  text: string
  bullets: string[]
  tags: string[]
  link: string
}

function backtickItems(raw: string): string[] {
  const ticks = [...raw.matchAll(/`([^`]+)`/g)].map((m) => m[1].trim())
  if (ticks.length) return ticks.filter(Boolean)
  return raw.split(/[,，、/|\s]+/).map((s) => s.trim()).filter(Boolean)
}

/** 时间区间还原：`2021-09 – 至今` -> ['2021-09', '至今']；只拆 en dash，避免误伤日期里的连字符 */
function splitPeriod(period: string): [string, string] {
  const parts = period.split(/\s*–\s*/)
  if (parts.length !== 2) return [period.trim(), '']
  const start = parts[0].trim()
  return [start === '——' ? '' : start, parts[1].trim()]
}

/**
 * 条目头 `标题 · 副标题` 的拆分方向：
 * 教育背景副标题固定是「学历 · 专业」，按第一个分隔符拆；
 * 其余模块的公司 / 项目名可能自带「 · 」，按最后一个拆。
 */
function parseEntries(lines: string[], mode: 'first' | 'last' = 'last'): RawEntry[] {
  const entries: RawEntry[] = []
  let cur: RawEntry | null = null
  const textParts: string[] = []

  const flushText = () => {
    if (cur) cur.text = textParts.join('\n').trim()
    textParts.length = 0
  }

  for (const line of lines) {
    if (line.startsWith('### ')) {
      flushText()
      let head = line.slice(4).trim()
      let period = ''
      const pm = head.match(/\s*`\[([^\]]*)\]`\s*$/)
      if (pm) {
        period = pm[1].trim()
        head = head.slice(0, pm.index).trim()
      }
      const sep = ' · '
      const idx = mode === 'first' ? head.indexOf(sep) : head.lastIndexOf(sep)
      const title = idx === -1 ? head : head.slice(0, idx)
      const subtitle = idx === -1 ? '' : head.slice(idx + sep.length)
      cur = { title: title.trim(), subtitle: subtitle.trim(), period, text: '', bullets: [], tags: [], link: '' }
      entries.push(cur)
      continue
    }
    if (!cur) continue
    const trimmed = line.trim()
    if (!trimmed) continue
    if (trimmed.startsWith('**技术栈**：')) {
      cur.tags = backtickItems(trimmed.slice('**技术栈**：'.length))
    } else if (trimmed.startsWith('**链接**：')) {
      cur.link = trimmed.slice('**链接**：'.length).trim()
    } else if (trimmed.startsWith('- ')) {
      cur.bullets.push(trimmed.slice(2).trim())
    } else {
      textParts.push(trimmed)
    }
  }
  flushText()
  return entries
}

function parseContactToken(token: string, basic: Partial<BasicInfo>, warnings: string[]) {
  const t = token.trim()
  if (!t) return
  if (t.includes('@')) {
    basic.email = t
  } else if (/github\.com/i.test(t)) {
    basic.github = t
  } else if (/^https?:\/\//i.test(t) || /^www\./i.test(t)) {
    basic.website = t
  } else if ((JOB_STATUSES as string[]).includes(t)) {
    basic.jobStatus = t as JobStatus
  } else if (/\d+\s*年/.test(t)) {
    basic.yearsOfExperience = t
  } else if (/\d+\s*[kK千万]/.test(t) || /面议|薪/.test(t)) {
    basic.expectedSalary = t
  } else if (/^[\d+\-()（）\s]{5,}$/.test(t)) {
    basic.phone = t
  } else if (!basic.city) {
    basic.city = t
  } else {
    warnings.push(`联系方式「${t}」无法归类，已忽略`)
  }
}

function parseSkillsBody(lines: string[], plan: MarkdownApplyPlan) {
  for (const raw of lines) {
    const line = raw.trim()
    if (!line) continue
    if (line.startsWith('**关键词**：')) {
      plan.skillTags = backtickItems(line.slice('**关键词**：'.length)).map((label) => ({ id: uid('tag'), label }))
      continue
    }
    if (!line.startsWith('- ')) continue
    const body = line.slice(2).trim()
    const groupMatch = body.match(/^\*\*(.+?)\*\*：(.*)$/)
    const category = groupMatch ? TECH_CATEGORIES.find((c) => c.label === groupMatch[1]) : undefined
    if (groupMatch && category) {
      for (const piece of groupMatch[2].split('、')) {
        const item = piece.trim()
        if (!item) continue
        const pm = item.match(/^(.+?)（(.+?)）$/)
        const name = (pm ? pm[1] : item).trim()
        const levelRaw = pm ? pm[2].trim() : '熟悉'
        const proficiency: Proficiency = (PROFICIENCIES as string[]).includes(levelRaw)
          ? (levelRaw as Proficiency)
          : '熟悉'
        if (pm && proficiency !== levelRaw) plan.warnings.push(`「${name}」的熟练度「${levelRaw}」无效，已按「熟悉」处理`)
        const known = findTech(name)
        plan.techs.push({ name, category: known?.category ?? category.id, proficiency })
      }
    } else {
      plan.skillLines.push({ id: uid('line'), text: body, source: 'md', edited: true })
    }
  }
}

function toEducation(e: RawEntry): EducationItem {
  const [start, end] = splitPeriod(e.period)
  const parts = e.subtitle.split(' · ').map((s) => s.trim()).filter(Boolean)
  const degree = DEGREES.find((d) => d === parts[0])
  return {
    id: uid('edu'),
    school: e.title,
    degree: degree ?? '本科',
    major: degree ? parts.slice(1).join(' · ') : parts.join(' · '),
    startDate: start,
    endDate: end,
    detail: e.text
  }
}

function toExperience(e: RawEntry): ExperienceItem {
  const [start, end] = splitPeriod(e.period)
  return { id: uid('exp'), company: e.title, role: e.subtitle, startDate: start, endDate: end, bullets: e.bullets }
}

function toProject(e: RawEntry): ProjectItem {
  const [start, end] = splitPeriod(e.period)
  return {
    id: uid('proj'),
    name: e.title,
    role: e.subtitle,
    startDate: start,
    endDate: end,
    techStack: e.tags.join(', '),
    description: e.text,
    highlights: e.bullets,
    link: e.link
  }
}

function toAward(e: RawEntry): AwardItem {
  return { id: uid('award'), name: e.title, issuer: e.subtitle, date: e.period }
}

function toCustomItem(e: RawEntry): CustomSectionItem {
  return { id: uid('item'), title: e.title, subtitle: e.subtitle, period: e.period, detail: e.text, bullets: e.bullets }
}

/**
 * 把本应用导出的 Markdown 解析回内容字段。
 * 只负责内容，排版（meta）由调用方保留；无法识别的部分进 warnings 而不是静默丢弃。
 */
export function parseResumeMarkdown(md: string, current: ResumeData): MarkdownApplyPlan {
  const plan: MarkdownApplyPlan = {
    basic: {},
    summary: '',
    techs: [],
    skillTags: [],
    skillLines: [],
    educations: [],
    experiences: [],
    projects: [],
    awards: [],
    customSections: [],
    sectionOrder: [],
    titles: {},
    warnings: []
  }

  const titleToKey = new Map<string, string>()
  for (const key of current.meta.sectionOrder) {
    titleToKey.set(sectionTitle(current, key), key)
  }
  for (const [key, title] of Object.entries(SECTION_TITLES)) {
    if (!titleToKey.has(title)) titleToKey.set(title, key)
  }

  const lines = md.split(/\r?\n/)
  let inHeader = true
  let sectionTitleRaw = ''
  let sectionLines: string[] = []

  const flushSection = () => {
    if (!sectionTitleRaw) return
    const title = sectionTitleRaw.trim()
    const key = titleToKey.get(title) ?? `custom:${uid('sec')}`
    const isNewCustom = key.startsWith('custom:') && !current.customSections.some((s) => s.id === key)
    plan.sectionOrder.push(key)

    if (key === 'summary') {
      plan.summary = sectionLines.join('\n').trim()
    } else if (key === 'skills') {
      parseSkillsBody(sectionLines, plan)
    } else if (key === 'education') {
      plan.educations = parseEntries(sectionLines, 'first').map(toEducation)
    } else if (key === 'experience') {
      plan.experiences = parseEntries(sectionLines).map(toExperience)
    } else if (key === 'projects') {
      plan.projects = parseEntries(sectionLines).map(toProject)
    } else if (key === 'awards') {
      plan.awards = parseEntries(sectionLines).map(toAward)
    } else {
      const existing = current.customSections.find((s) => s.id === key)
      const hasEntries = sectionLines.some((l) => l.startsWith('### '))
      const kind: CustomSection['kind'] = existing?.kind ?? (hasEntries ? 'entry' : 'list')
      const items: CustomSectionItem[] =
        kind === 'entry'
          ? parseEntries(sectionLines).map(toCustomItem)
          : sectionLines
              .map((l) => l.trim())
              .filter((l) => l.startsWith('- '))
              .map((l) => {
                const text = l.slice(2).trim()
                const ci = text.indexOf('：')
                return {
                  id: uid('item'),
                  title: ci > 0 ? text.slice(0, ci).trim() : '',
                  subtitle: '',
                  period: '',
                  detail: ci > 0 ? text.slice(ci + 1).trim() : text,
                  bullets: []
                }
              })
      plan.customSections.push({ id: key, title: existing?.title ?? title, kind, items })
      if (isNewCustom && items.length === 0) {
        plan.warnings.push(`模块「${title}」没有可识别的内容`)
      }
    }

    if (key in SECTION_TITLES && title !== SECTION_TITLES[key as keyof typeof SECTION_TITLES]) {
      plan.titles[key] = title
    }
    sectionTitleRaw = ''
    sectionLines = []
  }

  for (const line of lines) {
    if (line.startsWith('## ')) {
      flushSection()
      inHeader = false
      sectionTitleRaw = line.slice(3)
      continue
    }
    if (!inHeader) {
      if (sectionTitleRaw) sectionLines.push(line)
      continue
    }

    const trimmed = line.trim()
    if (!trimmed || trimmed === '---') continue
    if (trimmed.startsWith('# ')) {
      const name = trimmed.slice(2).trim()
      plan.basic.name = name === '（姓名）' ? '' : name
      continue
    }
    if (/^\*\*[^*]+\*\*$/.test(trimmed)) {
      const inner = trimmed.slice(2, -2)
      const [intention, years] = inner.split('｜').map((s) => s.trim())
      plan.basic.jobIntention = intention ?? ''
      if (years) plan.basic.yearsOfExperience = years
      continue
    }
    const photo = trimmed.match(/^!\[[^\]]*\]\(([^)]+)\)$/)
    if (photo) {
      if (photo[1].startsWith('data:')) plan.basic.photo = photo[1]
      else plan.warnings.push('证件照只支持本机上传的 dataURL，外部图片链接已忽略')
      continue
    }
    for (const token of trimmed.split('|')) parseContactToken(token, plan.basic, plan.warnings)
  }
  flushSection()

  if (!plan.basic.name && plan.basic.name !== '') plan.warnings.push('未找到「# 姓名」标题，姓名保持不变')
  if (!plan.sectionOrder.length) plan.warnings.push('未找到任何「## 模块」标题，内容未改动')
  return plan
}
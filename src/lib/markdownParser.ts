import type {
  AwardItem,
  BasicInfo,
  CustomSection,
  CustomSectionItem,
  Degree,
  EducationItem,
  ExperienceItem,
  FieldKey,
  JobStatus,
  Proficiency,
  ProjectItem,
  ResumeData,
  SelectedTech,
  SkillLine,
  SkillTag
} from '@/types/resume'
import { PROFICIENCIES } from '@/types/resume'
import { FIELD_LABELS } from '@/types/design'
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
  /**
   * 栏目开关：联系方式行使用「标签：」格式（或整行被删）时，
   * 出现 -> true、被删 -> false；未出现且本来就没有值的字段不动。
   */
  fieldVisibility: Partial<Record<FieldKey, boolean>>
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

/** 去掉首尾空白行，但保留每行内部与行尾的空格（所见即所得） */
function trimBlankLines(parts: string[]): string {
  const arr = [...parts]
  while (arr.length && !arr[0].trim()) arr.shift()
  while (arr.length && !arr[arr.length - 1].trim()) arr.pop()
  return arr.join('\n')
}

/** 取「- 」列表项之后的原文，保留内部与行尾空格 */
function bulletContent(raw: string): string {
  const at = raw.indexOf('- ')
  return at >= 0 ? raw.slice(at + 2) : raw.trim()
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
    if (cur) cur.text = trimBlankLines(textParts)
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
    if (!trimmed) {
      // 正文段落之间的空行原样保留，多段描述在预览里也分段显示
      if (textParts.length) textParts.push('')
      continue
    }
    if (trimmed.startsWith('**技术栈**：')) {
      const at = line.indexOf('**技术栈**：')
      cur.tags = backtickItems(line.slice(at + '**技术栈**：'.length))
    } else if (trimmed.startsWith('**链接**：')) {
      const at = line.indexOf('**链接**：')
      cur.link = line.slice(at + '**链接**：'.length)
    } else if (trimmed.startsWith('- ')) {
      cur.bullets.push(bulletContent(line))
    } else {
      textParts.push(line)
    }
  }
  flushText()
  return entries
}

/** 头部联系方式的字段标签 -> BasicInfo 键；无标签的老格式继续走内容猜测 */
const CONTACT_LABEL_KEYS: Record<string, keyof BasicInfo> = {
  电话: 'phone',
  手机: 'phone',
  邮箱: 'email',
  城市: 'city',
  现居: 'city',
  求职状态: 'jobStatus',
  状态: 'jobStatus',
  期望薪资: 'expectedSalary',
  薪资: 'expectedSalary',
  个人网站: 'website',
  网站: 'website',
  主页: 'website',
  GitHub: 'github',
  github: 'github',
  工作年限: 'yearsOfExperience',
  年限: 'yearsOfExperience'
}

/** BasicInfo 键 -> 对应的「展示栏目」开关键（meta.fields） */
const BASIC_KEY_TO_FIELD: Partial<Record<keyof BasicInfo, FieldKey>> = {
  phone: 'phone',
  email: 'email',
  city: 'city',
  jobStatus: 'jobStatus',
  expectedSalary: 'expectedSalary',
  website: 'website',
  github: 'github',
  yearsOfExperience: 'years'
}

/** 联系方式行里可增删的栏目，years 走标题行、photo 走编辑区，不在其中 */
const CONTACT_LINE_FIELDS: { basic: keyof BasicInfo; field: FieldKey }[] = (
  ['phone', 'email', 'city', 'jobStatus', 'expectedSalary', 'website', 'github'] as (keyof BasicInfo)[]
).map((basic) => ({ basic, field: BASIC_KEY_TO_FIELD[basic]! }))

interface ContactCtx {
  /** 在 MD 中出现过的栏目 */
  seen: Set<FieldKey>
  /** 联系方式行是否使用了「标签：」格式 */
  labeled: boolean
}

function parseContactToken(token: string, basic: Partial<BasicInfo>, warnings: string[], ctx: ContactCtx) {
  let t = token.trim()
  if (!t) return
  const ci = t.indexOf('：')
  if (ci > 0) {
    const label = t.slice(0, ci).trim()
    const value = t.slice(ci + 1).trim()
    const key = CONTACT_LABEL_KEYS[label]
    if (key) {
      ctx.labeled = true
      // 「求职状态：」留空 = 删除该栏目：不写值、不记 seen，由末尾统一置为隐藏
      if (!value) return
      if (key === 'jobStatus' && !(JOB_STATUSES as string[]).includes(value)) {
        warnings.push(`求职状态「${value}」不在预设选项内，已原样写入`)
      }
      ;(basic as Record<string, unknown>)[key] = value
      const field = BASIC_KEY_TO_FIELD[key]
      if (field) ctx.seen.add(field)
      return
    }
    warnings.push(`无法识别字段「${label}」，已按内容猜测归类`)
    t = value
  }
  // 无标签的老格式：按内容猜测归类，猜中的栏目同样视为「在 MD 中出现」
  if (t.includes('@')) {
    basic.email = t
    ctx.seen.add('email')
  } else if (/github\.com/i.test(t)) {
    basic.github = t
    ctx.seen.add('github')
  } else if (/^https?:\/\//i.test(t) || /^www\./i.test(t)) {
    basic.website = t
    ctx.seen.add('website')
  } else if ((JOB_STATUSES as string[]).includes(t)) {
    basic.jobStatus = t as JobStatus
    ctx.seen.add('jobStatus')
  } else if (/\d+\s*年/.test(t)) {
    basic.yearsOfExperience = t
    ctx.seen.add('years')
  } else if (/\d+\s*[kK千万]/.test(t) || /面议|薪/.test(t)) {
    basic.expectedSalary = t
    ctx.seen.add('expectedSalary')
  } else if (/^[\d+\-()（）\s]{5,}$/.test(t)) {
    basic.phone = t
    ctx.seen.add('phone')
  } else if (!basic.city) {
    basic.city = t
    ctx.seen.add('city')
  } else {
    warnings.push(`联系方式「${t}」无法归类，已忽略`)
  }
}

function parseSkillsBody(lines: string[], plan: MarkdownApplyPlan) {
  for (const raw of lines) {
    const line = raw.trim()
    if (!line) continue
    if (line.startsWith('**关键词**：')) {
      plan.skillTags = backtickItems(raw.slice(raw.indexOf('**关键词**：') + '**关键词**：'.length)).map((label) => ({ id: uid('tag'), label }))
      continue
    }
    if (!line.startsWith('- ')) continue
    // 分组行按修剪后的文本匹配，普通技能句保留用户原始空格
    const body = line.slice(2).trim()
    const bodyRaw = bulletContent(raw)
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
      plan.skillLines.push({ id: uid('line'), text: bodyRaw, source: 'md', edited: true })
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
    fieldVisibility: {},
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
      plan.summary = trimBlankLines(sectionLines)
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
              .filter((l) => l.trim().startsWith('- '))
              .map((l) => {
                const text = bulletContent(l)
                const ci = text.indexOf('：')
                return {
                  id: uid('item'),
                  // 标题 / 说明都不裁剪：行首缩进与冒号后的空格按原样保留
                  title: ci > 0 ? text.slice(0, ci) : '',
                  subtitle: '',
                  period: '',
                  detail: ci > 0 ? text.slice(ci + 1) : text,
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

  const contactCtx: ContactCtx = { seen: new Set(), labeled: false }
  let contactLines = 0
  let headlineSeen = false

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
      headlineSeen = true
      const inner = trimmed.slice(2, -2)
      const [intention, years] = inner.split(/[|｜]/).map((s) => s.trim())
      plan.basic.jobIntention = intention ?? ''
      if (years) {
        plan.basic.yearsOfExperience = years
        plan.fieldVisibility.years = true
      }
      continue
    }
    const photo = trimmed.match(/^!\[[^\]]*\]\(([^)]+)\)$/)
    if (photo) {
      if (photo[1].startsWith('data:')) plan.basic.photo = photo[1]
      else plan.warnings.push('证件照只支持本机上传的 dataURL，外部图片链接已忽略')
      continue
    }
    contactLines++
    for (const token of trimmed.split(/[|｜]/)) parseContactToken(token, plan.basic, plan.warnings, contactCtx)
  }
  flushSection()

  /* 栏目显隐：联系方式行用了「标签：」格式，或整行被删除时，MD 就是这份简历的完整清单——
     与「删掉整个 ## 模块 = 隐藏模块」同一套语义：出现 -> 展示；曾展示但被删 -> 移除并清空（可撤销 / 重填还原）。
     老格式（无标签的一行联系方式）保守处理，不主动删除任何栏目。 */
  const contactsAuthoritative = contactCtx.labeled || contactLines === 0
  if (contactsAuthoritative) {
    for (const { basic, field } of CONTACT_LINE_FIELDS) {
      if (contactCtx.seen.has(field)) {
        plan.fieldVisibility[field] = true
        continue
      }
      if (current.meta.fields[field] === false) continue
      if (!current.basic[basic]) continue
      plan.fieldVisibility[field] = false
      ;(plan.basic as Record<string, unknown>)[basic] = ''
      plan.warnings.push(`已移除「${FIELD_LABELS[field]}」栏目：内容已清空，可用顶栏撤销或在编辑区重新填写`)
    }
  }
  if (headlineSeen && plan.fieldVisibility.years !== true && !contactCtx.seen.has('years')) {
    if (current.meta.fields.years !== false && current.basic.yearsOfExperience) {
      plan.fieldVisibility.years = false
      plan.basic.yearsOfExperience = ''
      plan.warnings.push('已移除「工作年限」栏目：内容已清空，可在标题行补回「｜ 年限」或撤销')
    }
  }

  if (!plan.basic.name && plan.basic.name !== '') plan.warnings.push('未找到「# 姓名」标题，姓名保持不变')
  if (!plan.sectionOrder.length) plan.warnings.push('未找到任何「## 模块」标题，内容未改动')
  return plan
}
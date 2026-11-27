/**
 * 简历数据模型 —— 全站唯一事实来源（single source of truth）。
 * 预览、Markdown、PDF、DOCX、JSON 导入导出全部由此派生，保证排版一致。
 * 内容字段与排版字段分离：切换模板 / 个性化只改 meta，不会动任何已填写内容。
 */
import type { CustomSection, DesignTokens, FieldKey, SavedPreset } from './design'

/** 熟练度分档，与业界「了解 / 熟悉 / 掌握 / 精通」表述对齐 */
export type Proficiency = '了解' | '熟悉' | '掌握' | '精通'

export const PROFICIENCIES: Proficiency[] = ['了解', '熟悉', '掌握', '精通']

export type JobStatus = '应届毕业生' | '在职-考虑机会' | '离职-随时到岗' | '实习可转正' | '暂不看机会'

export type TechCategoryId =
  | 'language'
  | 'frontend'
  | 'backend'
  | 'database'
  | 'middleware'
  | 'devops'
  | 'ai'
  | 'cs'
  | 'product'
  | 'design'
  | 'soft'
  | 'business'
  | 'finance'
  | 'legal'
  | 'medical'
  | 'education'
  | 'research'
  | 'media'
  | 'org'
  | 'security'

export interface TechItem {
  /** 展示名，注意专有名词大小写（MySQL / Java / iOS） */
  name: string
  category: TechCategoryId
  /** 技能描述里使用的主题短语，例如「Python 编程与常用标准库」 */
  subject: string
  /** 可选：覆盖某一档的描述，让高阶描述更有信息量 */
  levels?: Partial<Record<Proficiency, string>>
  aliases?: string[]
}

export interface TechCategory {
  id: TechCategoryId
  label: string
  hint: string
}

export interface SelectedTech {
  name: string
  category: TechCategoryId
  proficiency: Proficiency
}

export interface Career {
  id: string
  label: string
  group: string
  /** 目标岗位关键词，用于生成求职意向默认值 */
  aliases: string[]
  /** 推荐的技能（技术栈 name 或分类 id） */
  recommendedTech: string[]
  /** 推荐技能标签（非技术类，展示用） */
  recommendedTags: string[]
  /** 该岗位默认的技能描述强调点 */
  emphasis: string[]
}

export interface BasicInfo {
  name: string
  jobIntention: string
  phone: string
  email: string
  city: string
  website: string
  github: string
  jobStatus: JobStatus
  expectedSalary: string
  yearsOfExperience: string
  /** 证件照：只保存在本机草稿里（dataURL），不会上传到任何服务器 */
  photo: string | null
  photoShape: 'square' | 'circle'
  /** 证件照高宽比（1=1:1 方图，1.4=一寸/二寸 5:7，1.2857=小二寸 7:9），默认 1 */
  photoAspect?: number
}

export type Degree = '大专' | '本科' | '硕士' | '博士' | '高中/中专'

export interface EducationItem {
  id: string
  school: string
  major: string
  degree: Degree
  startDate: string
  endDate: string
  /** 绩点 / 排名 / 主修课程等补充信息 */
  detail: string
}

export interface ExperienceItem {
  id: string
  company: string
  role: string
  startDate: string
  endDate: string
  /** 工作内容要点，一条一行，导出为 bullet */
  bullets: string[]
}

export interface ProjectItem {
  id: string
  name: string
  role: string
  startDate: string
  endDate: string
  /** 项目技术栈，自由文本，导出为 tag */
  techStack: string
  description: string
  /** 个人职责 / 成果要点 */
  highlights: string[]
  link: string
}

export interface AwardItem {
  id: string
  name: string
  date: string
  issuer: string
}

export interface SkillTag {
  id: string
  label: string
}

/** 技能描述行：由技术栈自动生成，允许用户二次编辑 */
export interface SkillLine {
  id: string
  text: string
  /** 生成来源，用于判断是否已被人工改写 */
  source: string
  edited: boolean
}

/** 模板 id 现在是开放字符串（模板库 32 套 + 用户自定义样式） */
export type TemplateId = string

/** 内置模块 key；自定义模块使用 'custom:xxx' 形式的 id */
export type SectionKey =
  | 'summary'
  | 'skills'
  | 'experience'
  | 'projects'
  | 'education'
  | 'awards'

export const BUILTIN_SECTIONS: SectionKey[] = [
  'summary',
  'skills',
  'experience',
  'projects',
  'education',
  'awards'
]

export interface ResumeMeta {
  /** 当前模板（模板库 id） */
  designId: string
  /** 兼容旧草稿字段，始终与 designId 同步 */
  templateId: TemplateId
  /** 主题色，hex */
  themeColor: string
  /** 正文字号，pt */
  fontSize: number
  lineHeight: number
  /** 是否显示证件照 */
  showPhoto: boolean
  /** 模块顺序，含自定义模块 id */
  sectionOrder: string[]
  /** A4 页边距（mm） */
  margin: number
  /** 用户在模板之上的个性化改动 */
  overrides: Partial<DesignTokens>
  /** 切换模板时是否保留个性化改动 */
  keepPersonalization: boolean
  /** 基本信息字段显隐 */
  fields: Record<FieldKey, boolean>
  /** 模块标题改名 */
  titles: Record<string, string>
  /** 隐藏的模块 id */
  hidden: string[]
  /** 用户保存的「我的样式」 */
  presets: SavedPreset[]
}

export interface ResumeData {
  version: number
  updatedAt: string
  basic: BasicInfo
  careerId: string
  /** 已选技术栈 */
  techs: SelectedTech[]
  /** 技能标签（非技术类） */
  skillTags: SkillTag[]
  /** 技能描述（自动生成 + 可编辑） */
  skillLines: SkillLine[]
  educations: EducationItem[]
  experiences: ExperienceItem[]
  projects: ProjectItem[]
  awards: AwardItem[]
  /** 用户自定义模块：论文 / 专利 / 证书 / 语言 / 志愿 / 作品集 … */
  customSections: CustomSection[]
  summary: string
  meta: ResumeMeta
}

export type { CustomSection, CustomSectionItem, DesignTokens, FieldKey, SavedPreset } from './design'
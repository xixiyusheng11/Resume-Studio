/**
 * 排版令牌（Design Tokens）—— 简历外观的唯一描述。
 * 一套模板 = 一组令牌预设；用户的个性化修改 = 覆盖在预设之上的 overrides。
 * 预览、PDF、DOCX 都从同一份解析后的令牌派生，因此「看到的 == 导出的」。
 */

export type LayoutId =
  | 'single'
  | 'sidebar-left'
  | 'sidebar-right'
  | 'banner'
  | 'timeline'
  | 'academic'
  | 'compact'

export type HeaderStyle = 'plain' | 'band' | 'rule' | 'centered' | 'split' | 'monogram'

export type TitleStyle = 'plain' | 'bar' | 'underline' | 'boxed' | 'numbered' | 'caps' | 'side'

export type DividerStyle = 'none' | 'line' | 'dashed' | 'double' | 'thick' | 'gradient'

export type BulletGlyph = 'dot' | 'dash' | 'square' | 'chevron' | 'arrow' | 'star' | 'none'

export type DateLayout = 'right' | 'stacked' | 'inline' | 'badge'

export type TagStyle = 'soft' | 'solid' | 'outline' | 'plain' | 'pill'

export type SkillDisplay = 'groups' | 'tags' | 'inline' | 'list' | 'groups-tags'

export type PhotoPosition = 'header-right' | 'header-left' | 'sidebar' | 'none'

export type PhotoShape = 'square' | 'rounded' | 'circle'

export type ContactLayout = 'line' | 'grid' | 'stacked'

export type FontId = 'sans' | 'humanist' | 'serif' | 'song' | 'hei' | 'kai' | 'mono' | 'round'

export type NameColorMode = 'ink' | 'theme' | 'accent'

export interface DesignTokens {
  layout: LayoutId
  headerStyle: HeaderStyle
  titleStyle: TitleStyle
  divider: DividerStyle
  bulletGlyph: BulletGlyph
  dateLayout: DateLayout
  tagStyle: TagStyle
  skillDisplay: SkillDisplay

  fontBody: FontId
  fontHeading: FontId

  themeColor: string
  accentColor: string
  inkColor: string
  mutedColor: string
  paperColor: string
  sidebarColor: string

  /** 正文字号 pt */
  fontSize: number
  lineHeight: number
  /** 字间距 em */
  letterSpacing: number
  /** 姓名相对正文的倍数 */
  nameScale: number
  headingWeight: number
  nameColorMode: NameColorMode
  nameUppercase: boolean

  /** A4 页边距 mm */
  margin: number
  /** 侧栏宽度 mm */
  sidebarWidth: number
  /** 章节间距 em */
  sectionGap: number
  /** 条目间距 em */
  entryGap: number
  /** 条目之间是否加分隔线 */
  entryRule: boolean
  /** 教育/奖项等短条目是否双列排布 */
  compactGrid: boolean

  photoShow: boolean
  photoShape: PhotoShape
  /** 证件照边长 mm */
  photoSize: number
  photoPosition: PhotoPosition

  contactLayout: ContactLayout
  showContactLabels: boolean
  /** 总开关开启时，每个联系方式字段的「冒号前标签」是否单独展示 */
  contactLabelFields: Record<ContactFieldKey, boolean>
  sectionNumbering: boolean

  /** 侧栏版式中放进侧栏的模块 key */
  sidebarSections: string[]
}

export type DesignTokenKey = keyof DesignTokens

/** 模板预设：一组令牌 + 面向的岗位 */
export interface DesignPreset {
  id: string
  label: string
  desc: string
  bestFor: string
  /** 分组，用于模板库筛选 */
  group: DesignGroup
  /** 适配的职业 id（careers.ts） */
  careers: string[]
  /** 单栏对网申机读更友好 */
  singleColumn: boolean
  tokens: Partial<DesignTokens>
  /** 推荐的模块顺序（用户可一键采用，不会自动覆盖已有排序） */
  suggestedOrder?: string[]
}

export type DesignGroup =
  | '通用机读'
  | '技术研发'
  | '产品设计'
  | '市场运营'
  | '金融法务'
  | '医疗教育'
  | '学术应届'
  | '职能管理'

/** 用户保存的「我的样式」 */
export interface SavedPreset {
  id: string
  name: string
  createdAt: string
  /** 基于哪个模板 */
  baseId: string
  tokens: Partial<DesignTokens>
}

/** 可自定义的额外模块（论文 / 专利 / 证书 / 语言 / 志愿 / 作品集 …） */
export interface CustomSectionItem {
  id: string
  title: string
  subtitle: string
  period: string
  detail: string
  bullets: string[]
}

export interface CustomSection {
  id: string
  title: string
  /** entry：标题 + 时间 + 描述；list：逐条要点 */
  kind: 'entry' | 'list'
  items: CustomSectionItem[]
}

/** 基本信息里可显隐的字段 */
export type FieldKey =
  | 'phone'
  | 'email'
  | 'city'
  | 'jobStatus'
  | 'expectedSalary'
  | 'website'
  | 'github'
  | 'years'
  | 'photo'

export const FIELD_LABELS: Record<FieldKey, string> = {
  phone: '电话',
  email: '邮箱',
  city: '城市',
  jobStatus: '求职状态',
  expectedSalary: '期望薪资',
  website: '个人网站',
  github: 'GitHub',
  years: '工作年限',
  photo: '证件照'
}

/** 联系方式行里可单独控制标签显隐的字段（受「联系方式带字段名」总开关约束） */
export const CONTACT_FIELD_KEYS = ['phone', 'email', 'city', 'jobStatus', 'expectedSalary', 'website', 'github'] as const
export type ContactFieldKey = (typeof CONTACT_FIELD_KEYS)[number]

export const DEFAULT_CONTACT_LABEL_FIELDS: Record<ContactFieldKey, boolean> = Object.fromEntries(
  CONTACT_FIELD_KEYS.map((k) => [k, true])
) as Record<ContactFieldKey, boolean>
import type { DesignPreset, DesignTokens, FontId, SavedPreset } from '@/types/design'
import { CONTACT_FIELD_KEYS, DEFAULT_CONTACT_LABEL_FIELDS } from '@/types/design'
import type { ResumeMeta } from '@/types/resume'
import { isDark, mixHex, normalizeHex } from './color'

/** 字体栈全部使用系统可得字体，离线与打印环境下都能稳定回退 */
export const FONT_STACKS: Record<FontId, { label: string; css: string; word: string }> = {
  sans: {
    label: '现代无衬线',
    css: "'Inter', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', system-ui, sans-serif",
    word: 'Microsoft YaHei'
  },
  humanist: {
    label: '人文无衬线',
    css: "'Optima', 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif",
    word: 'Microsoft YaHei'
  },
  serif: {
    label: '西文衬线',
    css: "'Georgia', 'Times New Roman', 'Songti SC', 'SimSun', serif",
    word: 'Georgia'
  },
  song: {
    label: '中文宋体',
    css: "'Songti SC', 'SimSun', 'Noto Serif CJK SC', 'Source Han Serif SC', serif",
    word: 'SimSun'
  },
  hei: {
    label: '中文黑体',
    css: "'PingFang SC', 'Heiti SC', 'Microsoft YaHei', 'SimHei', sans-serif",
    word: 'SimHei'
  },
  kai: {
    label: '楷体',
    css: "'Kaiti SC', 'STKaiti', 'KaiTi', 'Songti SC', serif",
    word: 'KaiTi'
  },
  mono: {
    label: '等宽代码',
    css: "'JetBrains Mono', 'SFMono-Regular', Consolas, 'Courier New', monospace",
    word: 'Consolas'
  },
  round: {
    label: '圆润亲和',
    css: "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', 'Varela Round', 'PingFang SC', 'Microsoft YaHei', sans-serif",
    word: 'Microsoft YaHei'
  }
}

export const FONT_OPTIONS = (Object.keys(FONT_STACKS) as FontId[]).map((id) => ({
  value: id,
  label: FONT_STACKS[id].label
}))

/** 令牌默认值：任何预设都在这之上做差量覆盖 */
export const BASE_TOKENS: DesignTokens = {
  layout: 'single',
  headerStyle: 'plain',
  titleStyle: 'underline',
  divider: 'line',
  bulletGlyph: 'dot',
  dateLayout: 'right',
  tagStyle: 'soft',
  skillDisplay: 'groups-tags',
  fontBody: 'sans',
  fontHeading: 'sans',
  themeColor: '#1d4ed8',
  accentColor: '#f59e0b',
  inkColor: '#1f2937',
  mutedColor: '#6b7280',
  paperColor: '#ffffff',
  sidebarColor: '#111c33',
  fontSize: 10.5,
  lineHeight: 1.55,
  letterSpacing: 0,
  nameScale: 2.15,
  headingWeight: 700,
  nameColorMode: 'ink',
  nameUppercase: false,
  margin: 14,
  sidebarWidth: 62,
  sectionGap: 1.25,
  entryGap: 0.85,
  entryRule: false,
  compactGrid: false,
  photoShow: true,
  photoShape: 'square',
  photoSize: 26,
  photoPosition: 'header-right',
  contactLayout: 'line',
  showContactLabels: false,
  contactLabelFields: { ...DEFAULT_CONTACT_LABEL_FIELDS },
  sectionNumbering: false,
  sidebarSections: ['skills', 'education', 'awards']
}

/** 与旧版 meta 平铺字段保持同步的令牌（导出器与历史草稿都读它们） */
export const LEGACY_TOKEN_KEYS = ['themeColor', 'fontSize', 'lineHeight', 'margin', 'photoShow'] as const

export interface Palette {
  id: string
  label: string
  theme: string
  accent: string
  ink: string
  muted: string
  paper: string
  sidebar: string
}

/** 精选配色：深色主色保证打印与低亮屏幕可读，强调色只用于小面积点缀 */
export const PALETTES: Palette[] = [
  { id: 'cobalt', label: '钴蓝', theme: '#1d4ed8', accent: '#f59e0b', ink: '#1f2937', muted: '#6b7280', paper: '#ffffff', sidebar: '#111c33' },
  { id: 'graphite', label: '石墨', theme: '#334155', accent: '#0ea5e9', ink: '#111827', muted: '#64748b', paper: '#ffffff', sidebar: '#0f172a' },
  { id: 'teal', label: '靛青', theme: '#0f766e', accent: '#f97316', ink: '#132420', muted: '#5f7470', paper: '#ffffff', sidebar: '#0b2b28' },
  { id: 'crimson', label: '赭红', theme: '#b91c1c', accent: '#1d4ed8', ink: '#231a1a', muted: '#7a6a6a', paper: '#fffdfa', sidebar: '#2a1414' },
  { id: 'violet', label: '紫罗兰', theme: '#6d28d9', accent: '#22d3ee', ink: '#1e1b2e', muted: '#6f6a85', paper: '#ffffff', sidebar: '#1b1436' },
  { id: 'amber', label: '琥珀', theme: '#b45309', accent: '#0f766e', ink: '#241d13', muted: '#7c6f5c', paper: '#fffdf7', sidebar: '#2c1f0d' },
  { id: 'forest', label: '松绿', theme: '#15803d', accent: '#b45309', ink: '#15211a', muted: '#5f7266', paper: '#ffffff', sidebar: '#0f2417' },
  { id: 'magenta', label: '品红', theme: '#be185d', accent: '#7c3aed', ink: '#251720', muted: '#7d6672', paper: '#fffafc', sidebar: '#2b0f1e' },
  { id: 'ocean', label: '深海', theme: '#0e7490', accent: '#facc15', ink: '#12222b', muted: '#5d7580', paper: '#ffffff', sidebar: '#08222e' },
  { id: 'ink', label: '纯墨', theme: '#111827', accent: '#dc2626', ink: '#111827', muted: '#6b7280', paper: '#ffffff', sidebar: '#111827' },
  { id: 'plum', label: '梅紫', theme: '#4c1d95', accent: '#f472b6', ink: '#1d1730', muted: '#6d6486', paper: '#fdfcff', sidebar: '#1a1035' },
  { id: 'rust', label: '铁锈', theme: '#c2410c', accent: '#0d9488', ink: '#241a14', muted: '#7d6a5d', paper: '#fffcf8', sidebar: '#2a160c' }
]

export function paletteToTokens(p: Palette): Partial<DesignTokens> {
  return {
    themeColor: p.theme,
    accentColor: p.accent,
    inkColor: p.ink,
    mutedColor: p.muted,
    paperColor: p.paper,
    sidebarColor: p.sidebar
  }
}

export function presetTokens(preset: DesignPreset | undefined): DesignTokens {
  return { ...BASE_TOKENS, ...(preset?.tokens ?? {}) }
}

/**
 * 解析最终令牌：预设默认值 → meta 平铺字段 → 用户 overrides。
 * 所有渲染出口都调用它，避免各处各自拼样式。
 */
export function resolveDesign(meta: ResumeMeta, presets: Record<string, DesignPreset>): DesignTokens {
  const base = presetTokens(presets[meta.designId] ?? presets[meta.templateId])
  return {
    ...base,
    themeColor: normalizeHex(meta.themeColor),
    fontSize: meta.fontSize,
    lineHeight: meta.lineHeight,
    margin: meta.margin,
    photoShow: meta.showPhoto,
    ...(meta.overrides ?? {})
  }
}

/** 令牌 -> 纸张 CSS 变量（派生色在 JS 里算好，导出时不依赖 color-mix） */
export function buildPaperVars(d: DesignTokens): Record<string, string> {
  const theme = normalizeHex(d.themeColor)
  const accent = normalizeHex(d.accentColor)
  const ink = normalizeHex(d.inkColor)
  const paper = normalizeHex(d.paperColor)
  const side = normalizeHex(d.sidebarColor)
  const sideLight = !isDark(side)
  const sideInk = sideLight ? ink : '#ffffff'
  return {
    '--rp-theme': theme,
    '--rp-accent': accent,
    '--rp-ink': ink,
    '--rp-muted': normalizeHex(d.mutedColor),
    '--rp-paper': paper,
    '--rp-side': side,
    '--rp-side-ink': sideInk,
    '--rp-side-muted': sideLight ? mixHex(ink, side, 0.62) : mixHex('#ffffff', side, 0.74),
    '--rp-side-line': sideLight ? mixHex(ink, side, 0.18) : mixHex('#ffffff', side, 0.26),
    '--rp-side-soft': sideLight ? mixHex(theme, side, 0.12) : mixHex('#ffffff', side, 0.16),
    '--rp-soft': mixHex(theme, paper, 0.1),
    '--rp-line': mixHex(ink, paper, 0.16),
    '--rp-theme-line': mixHex(theme, paper, 0.28),
    '--rp-theme-mid': mixHex(theme, paper, 0.5),
    '--rp-accent-soft': mixHex(accent, paper, 0.14),
    '--rp-font-body': FONT_STACKS[d.fontBody]?.css ?? FONT_STACKS.sans.css,
    '--rp-font-head': FONT_STACKS[d.fontHeading]?.css ?? FONT_STACKS.sans.css,
    '--rp-name-scale': String(d.nameScale),
    '--rp-heading-weight': String(d.headingWeight),
    '--rp-letter-spacing': `${d.letterSpacing}em`,
    '--rp-section-gap': `${d.sectionGap}em`,
    '--rp-entry-gap': `${d.entryGap}em`,
    '--rp-sidebar-width': `${d.sidebarWidth}mm`,
    '--rp-photo-size': `${d.photoSize}mm`,
    fontSize: `${d.fontSize}pt`,
    lineHeight: String(d.lineHeight),
    padding: `${d.margin}mm`,
    letterSpacing: `${d.letterSpacing}em`,
    background: paper,
    color: ink
  }
}

/** 用户样式与预设默认值的差量，保存「我的样式」时只记录改动部分 */
export function diffTokens(current: DesignTokens, base: DesignTokens): Partial<DesignTokens> {
  const out: Record<string, unknown> = {}
  for (const key of Object.keys(BASE_TOKENS) as (keyof DesignTokens)[]) {
    const a = current[key]
    const b = base[key]
    if (Array.isArray(a) && Array.isArray(b)) {
      if (a.join('|') !== b.join('|')) out[key] = [...a]
    } else if (a && b && typeof a === 'object' && typeof b === 'object') {
      if (JSON.stringify(a) !== JSON.stringify(b)) out[key] = a
    } else if (a !== b) {
      out[key] = a
    }
  }
  return out as Partial<DesignTokens>
}

const NUMERIC_RANGE: Partial<Record<keyof DesignTokens, [number, number]>> = {
  fontSize: [7, 18],
  lineHeight: [1.1, 2.4],
  letterSpacing: [-0.02, 0.2],
  nameScale: [1.2, 3.6],
  headingWeight: [400, 900],
  margin: [0, 30],
  sidebarWidth: [40, 90],
  sectionGap: [0.3, 2.6],
  entryGap: [0.2, 2],
  photoSize: [14, 55]
}

const STRING_ENUMS: Partial<Record<keyof DesignTokens, readonly string[]>> = {
  layout: ['single', 'sidebar-left', 'sidebar-right', 'banner', 'timeline', 'academic', 'compact'],
  headerStyle: ['plain', 'band', 'rule', 'centered', 'split', 'monogram'],
  titleStyle: ['plain', 'bar', 'underline', 'boxed', 'numbered', 'caps', 'side'],
  divider: ['none', 'line', 'dashed', 'double', 'thick', 'gradient'],
  bulletGlyph: ['dot', 'dash', 'square', 'chevron', 'arrow', 'star', 'none'],
  dateLayout: ['right', 'stacked', 'inline', 'badge'],
  tagStyle: ['soft', 'solid', 'outline', 'plain', 'pill'],
  skillDisplay: ['groups', 'tags', 'inline', 'list', 'groups-tags'],
  fontBody: Object.keys(FONT_STACKS),
  fontHeading: Object.keys(FONT_STACKS),
  photoShape: ['square', 'rounded', 'circle'],
  photoPosition: ['header-right', 'header-left', 'sidebar', 'none'],
  contactLayout: ['line', 'grid', 'stacked'],
  nameColorMode: ['ink', 'theme', 'accent']
}

const COLOR_KEYS: (keyof DesignTokens)[] = [
  'themeColor',
  'accentColor',
  'inkColor',
  'mutedColor',
  'paperColor',
  'sidebarColor'
]

/** 清洗外部 JSON / 旧草稿里的令牌：类型不对或超出可读范围的取值一律丢弃 */
export function sanitizeOverrides(raw: unknown): Partial<DesignTokens> {
  if (!raw || typeof raw !== 'object') return {}
  const input = raw as Record<string, unknown>
  const out: Record<string, unknown> = {}
  for (const key of Object.keys(BASE_TOKENS) as (keyof DesignTokens)[]) {
    if (!(key in input)) continue
    const value = input[key]
    const base = BASE_TOKENS[key]
    if (key === 'sidebarSections') {
      if (Array.isArray(value)) out[key] = value.filter((v): v is string => typeof v === 'string')
      continue
    }
    if (key === 'contactLabelFields') {
      if (value && typeof value === 'object' && !Array.isArray(value)) {
        const rec = value as Record<string, unknown>
        const picked: Record<string, boolean> = {}
        for (const f of CONTACT_FIELD_KEYS) {
          if (typeof rec[f] === 'boolean') picked[f] = rec[f] as boolean
        }
        out[key] = { ...DEFAULT_CONTACT_LABEL_FIELDS, ...picked }
      }
      continue
    }
    if (typeof base === 'boolean') {
      if (typeof value === 'boolean') out[key] = value
      continue
    }
    if (typeof base === 'number') {
      const n = Number(value)
      if (!Number.isFinite(n)) continue
      const range = NUMERIC_RANGE[key]
      out[key] = range ? Math.min(range[1], Math.max(range[0], n)) : n
      continue
    }
    if (typeof base === 'string') {
      if (typeof value !== 'string' || !value) continue
      if (COLOR_KEYS.includes(key)) {
        out[key] = normalizeHex(value)
        continue
      }
      const allowed = STRING_ENUMS[key]
      if (allowed && !allowed.includes(value)) continue
      out[key] = value
    }
  }
  return out as Partial<DesignTokens>
}

export function savedPresetTokens(p: SavedPreset, presets: Record<string, DesignPreset>): DesignTokens {
  return { ...presetTokens(presets[p.baseId]), ...p.tokens }
}

const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)]
const rand = (min: number, max: number, step = 1): number => {
  const n = min + Math.random() * (max - min)
  return Number((Math.round(n / step) * step).toFixed(2))
}

/**
 * 随机灵感：保留当前版式与内容，只换配色 / 字体 / 标题与符号语言，
 * 数值控制在可读范围内（字号 9.5-11.5pt、行高 1.4-1.7、边距 12-18mm）。
 */
export function randomizeTokens(current: DesignTokens): Partial<DesignTokens> {
  const palette = pick(PALETTES)
  const body = pick(['sans', 'humanist', 'hei', 'serif', 'song', 'round'] as FontId[])
  const heading: FontId = Math.random() < 0.4 ? pick(['mono', 'serif', 'hei', 'sans'] as FontId[]) : body
  return {
    ...paletteToTokens(palette),
    fontBody: body,
    fontHeading: heading,
    titleStyle: pick(['plain', 'bar', 'underline', 'boxed', 'numbered', 'caps', 'side'] as const),
    divider: pick(['none', 'line', 'dashed', 'double', 'thick', 'gradient'] as const),
    bulletGlyph: pick(['dot', 'dash', 'square', 'chevron', 'arrow', 'star'] as const),
    dateLayout: pick(['right', 'stacked', 'inline', 'badge'] as const),
    tagStyle: pick(['soft', 'solid', 'outline', 'plain', 'pill'] as const),
    headerStyle: current.layout === 'banner' ? 'band' : pick(['plain', 'band', 'rule', 'centered', 'split', 'monogram'] as const),
    fontSize: rand(9.5, 11.5, 0.5),
    lineHeight: rand(1.4, 1.7, 0.05),
    margin: rand(12, 18, 1),
    sectionGap: rand(0.9, 1.6, 0.05),
    entryGap: rand(0.5, 1.1, 0.05),
    nameScale: rand(1.8, 2.6, 0.05),
    letterSpacing: rand(0, 0.04, 0.01),
    headingWeight: pick([600, 700, 800]),
    nameColorMode: pick(['ink', 'theme', 'accent'] as const),
    sectionNumbering: Math.random() < 0.35,
    entryRule: Math.random() < 0.3,
    photoShape: pick(['square', 'rounded', 'circle'] as const)
  }
}

/** 版式 / 标题 / 符号等选项的中文标签，供控制区直接渲染 */
export const LAYOUT_OPTIONS: { value: DesignTokens['layout']; label: string; hint: string }[] = [
  { value: 'single', label: '单栏纵向', hint: '机读最友好，网申首选' },
  { value: 'sidebar-left', label: '左侧栏', hint: '技能与联系信息集中在左' },
  { value: 'sidebar-right', label: '右侧栏', hint: '正文在左，侧栏放技能' },
  { value: 'banner', label: '顶部色带', hint: '姓名与意向做成整幅色带' },
  { value: 'timeline', label: '时间轴', hint: '经历按时间线串联' },
  { value: 'academic', label: '学术排版', hint: '衬线、居中、编号章节' },
  { value: 'compact', label: '紧凑一页', hint: '压缩间距，短模块双列' }
]

export const HEADER_OPTIONS: { value: DesignTokens['headerStyle']; label: string }[] = [
  { value: 'plain', label: '朴素' },
  { value: 'band', label: '色块' },
  { value: 'rule', label: '粗线' },
  { value: 'centered', label: '居中' },
  { value: 'split', label: '左右分栏' },
  { value: 'monogram', label: '姓名首字徽标' }
]

export const TITLE_OPTIONS: { value: DesignTokens['titleStyle']; label: string }[] = [
  { value: 'plain', label: '纯文字' },
  { value: 'bar', label: '竖条' },
  { value: 'underline', label: '下划线' },
  { value: 'boxed', label: '色块框' },
  { value: 'numbered', label: '编号' },
  { value: 'caps', label: '宽字距' },
  { value: 'side', label: '侧标题' }
]

export const DIVIDER_OPTIONS: { value: DesignTokens['divider']; label: string }[] = [
  { value: 'none', label: '无' },
  { value: 'line', label: '细线' },
  { value: 'dashed', label: '虚线' },
  { value: 'double', label: '双线' },
  { value: 'thick', label: '粗线' },
  { value: 'gradient', label: '渐变' }
]

export const BULLET_OPTIONS: { value: DesignTokens['bulletGlyph']; label: string }[] = [
  { value: 'dot', label: '圆点' },
  { value: 'dash', label: '短横' },
  { value: 'square', label: '方块' },
  { value: 'chevron', label: '角标' },
  { value: 'arrow', label: '箭头' },
  { value: 'star', label: '星号' },
  { value: 'none', label: '无符号' }
]

export const DATE_OPTIONS: { value: DesignTokens['dateLayout']; label: string }[] = [
  { value: 'right', label: '右对齐' },
  { value: 'stacked', label: '标题下方' },
  { value: 'inline', label: '紧跟标题' },
  { value: 'badge', label: '徽章' }
]

export const TAG_OPTIONS: { value: DesignTokens['tagStyle']; label: string }[] = [
  { value: 'soft', label: '浅底' },
  { value: 'solid', label: '实色' },
  { value: 'outline', label: '描边' },
  { value: 'plain', label: '灰底' },
  { value: 'pill', label: '胶囊' }
]

export const SKILL_OPTIONS: { value: DesignTokens['skillDisplay']; label: string }[] = [
  { value: 'groups-tags', label: '分组 + 关键词' },
  { value: 'groups', label: '仅分组' },
  { value: 'tags', label: '仅关键词' },
  { value: 'inline', label: '一行罗列' },
  { value: 'list', label: '逐条列出' }
]

export const CONTACT_OPTIONS: { value: DesignTokens['contactLayout']; label: string }[] = [
  { value: 'line', label: '单行' },
  { value: 'grid', label: '两列' },
  { value: 'stacked', label: '逐行' }
]

export const PHOTO_POSITION_OPTIONS: { value: DesignTokens['photoPosition']; label: string }[] = [
  { value: 'header-right', label: '页眉右侧' },
  { value: 'header-left', label: '页眉左侧' },
  { value: 'sidebar', label: '侧栏顶部' },
  { value: 'none', label: '不显示' }
]
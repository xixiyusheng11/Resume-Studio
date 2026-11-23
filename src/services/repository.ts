import type { CustomSection, ResumeData, SavedPreset } from '@/types/resume'
import { BUILTIN_SECTIONS } from '@/types/resume'
import { createEmptyResume, DATA_VERSION, DEFAULT_FIELDS } from '@/data/sampleResume'
import { DEFAULT_DESIGN_ID, DESIGN_INDEX, LEGACY_DESIGN_MAP } from '@/data/designs'
import { presetTokens, sanitizeOverrides } from '@/utils/design'
import { normalizeHex } from '@/utils/color'
import { uid } from '@/utils/id'

/**
 * 简历存储抽象层。
 * 默认使用浏览器本机存储；接入 Python 后端时只要实现同一个接口（HttpRepository），
 * 业务代码（Pinia store / 组件）不需要改动。
 */
export interface ResumeRepository {
  readonly kind: 'local' | 'http'
  load(): Promise<ResumeData | null>
  save(data: ResumeData): Promise<void>
  clear(): Promise<void>
}

export const STORAGE_KEY = 'resume-studio:draft:1'

function num(value: unknown, fallback: number, min: number, max: number): number {
  const n = Number(value)
  if (!Number.isFinite(n)) return fallback
  return Math.min(max, Math.max(min, n))
}

function str(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}

function normalizeCustomSections(raw: unknown): CustomSection[] {
  if (!Array.isArray(raw)) return []
  const out: CustomSection[] = []
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue
    const s = item as Record<string, unknown>
    const id = str(s.id) || uid('custom')
    const items = Array.isArray(s.items) ? s.items : []
    out.push({
      id: id.startsWith('custom:') ? id : `custom:${id.replace(/^custom:/, '')}`,
      title: str(s.title, '自定义模块'),
      kind: s.kind === 'list' ? 'list' : 'entry',
      items: items
        .filter((i): i is Record<string, unknown> => !!i && typeof i === 'object')
        .map((i) => ({
          id: str(i.id) || uid('item'),
          title: str(i.title),
          subtitle: str(i.subtitle),
          period: str(i.period),
          detail: str(i.detail),
          bullets: Array.isArray(i.bullets) ? i.bullets.filter((b): b is string => typeof b === 'string') : []
        }))
    })
  }
  return out
}

function normalizePresets(raw: unknown): SavedPreset[] {
  if (!Array.isArray(raw)) return []
  const out: SavedPreset[] = []
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue
    const p = item as Record<string, unknown>
    const baseId = str(p.baseId)
    out.push({
      id: str(p.id) || uid('style'),
      name: str(p.name, '我的样式'),
      createdAt: str(p.createdAt, new Date().toISOString()),
      baseId: DESIGN_INDEX[baseId] ? baseId : DEFAULT_DESIGN_ID,
      tokens: sanitizeOverrides(p.tokens)
    })
  }
  return out
}

/** 补齐缺失字段，兼容旧草稿与外部导入的 JSON */
export function normalizeResume(raw: unknown): ResumeData {
  const base = createEmptyResume()
  if (!raw || typeof raw !== 'object') return base
  const input = raw as Partial<ResumeData>
  const rawMeta = (input.meta ?? {}) as Record<string, unknown>

  const customSections = normalizeCustomSections(input.customSections)

  // 模板 id 迁移：旧版 4 个 id 映射到新模板库，未知 id 回落到默认模板
  const requested = str(rawMeta.designId) || str(rawMeta.templateId)
  const designId = DESIGN_INDEX[requested]
    ? requested
    : LEGACY_DESIGN_MAP[requested] ?? DEFAULT_DESIGN_ID
  const preset = presetTokens(DESIGN_INDEX[designId])

  const merged: ResumeData = {
    ...base,
    ...input,
    version: DATA_VERSION,
    basic: { ...base.basic, ...(input.basic || {}) },
    careerId: str(input.careerId),
    techs: Array.isArray(input.techs) ? input.techs : [],
    skillTags: Array.isArray(input.skillTags) ? input.skillTags : [],
    skillLines: Array.isArray(input.skillLines) ? input.skillLines : [],
    educations: Array.isArray(input.educations) ? input.educations : [],
    experiences: Array.isArray(input.experiences) ? input.experiences : [],
    projects: Array.isArray(input.projects) ? input.projects : [],
    awards: Array.isArray(input.awards) ? input.awards : [],
    customSections,
    summary: str(input.summary),
    meta: {
      ...base.meta,
      designId,
      templateId: designId,
      themeColor: normalizeHex(str(rawMeta.themeColor, preset.themeColor)),
      fontSize: num(rawMeta.fontSize, preset.fontSize, 7, 18),
      lineHeight: num(rawMeta.lineHeight, preset.lineHeight, 1.1, 2.4),
      margin: num(rawMeta.margin, preset.margin, 0, 30),
      showPhoto: typeof rawMeta.showPhoto === 'boolean' ? rawMeta.showPhoto : preset.photoShow,
      overrides: sanitizeOverrides(rawMeta.overrides),
      keepPersonalization: rawMeta.keepPersonalization !== false,
      fields: { ...DEFAULT_FIELDS },
      titles: {},
      hidden: [],
      presets: normalizePresets(rawMeta.presets),
      sectionOrder: []
    }
  }

  // 字段显隐 / 标题改名 / 隐藏模块
  const rawFields = rawMeta.fields
  if (rawFields && typeof rawFields === 'object') {
    for (const key of Object.keys(DEFAULT_FIELDS) as (keyof typeof DEFAULT_FIELDS)[]) {
      const v = (rawFields as Record<string, unknown>)[key]
      if (typeof v === 'boolean') merged.meta.fields[key] = v
    }
  }
  const rawTitles = rawMeta.titles
  if (rawTitles && typeof rawTitles === 'object') {
    for (const [key, value] of Object.entries(rawTitles as Record<string, unknown>)) {
      if (typeof value === 'string' && value.trim()) merged.meta.titles[key] = value.trim()
    }
  }

  // 模块顺序：内置模块 + 自定义模块，未知 key 丢弃，缺失的补到末尾
  const known = [...BUILTIN_SECTIONS, ...customSections.map((s) => s.id)] as string[]
  const order = Array.isArray(rawMeta.sectionOrder) ? (rawMeta.sectionOrder as unknown[]) : []
  const picked = order.filter((k): k is string => typeof k === 'string' && known.includes(k))
  merged.meta.sectionOrder = [...picked, ...known.filter((k) => !picked.includes(k))]

  const rawHidden = rawMeta.hidden
  if (Array.isArray(rawHidden)) {
    merged.meta.hidden = rawHidden.filter((k): k is string => typeof k === 'string' && known.includes(k))
  }

  return merged
}

export class LocalStorageRepository implements ResumeRepository {
  readonly kind = 'local' as const

  constructor(private key: string = STORAGE_KEY) {}

  async load(): Promise<ResumeData | null> {
    try {
      const raw = localStorage.getItem(this.key)
      if (!raw) return null
      return normalizeResume(JSON.parse(raw))
    } catch (err) {
      console.warn('[storage] 读取草稿失败，已回退为空简历', err)
      return null
    }
  }

  async save(data: ResumeData): Promise<void> {
    localStorage.setItem(this.key, JSON.stringify({ ...data, updatedAt: new Date().toISOString() }))
  }

  async clear(): Promise<void> {
    localStorage.removeItem(this.key)
  }
}

/**
 * 预留的 HTTP 实现，用于后续接 Python（FastAPI / Django）后端。
 * 通过 VITE_RESUME_API=http://localhost:8000/api 打开即可替换本地存储。
 */
export class HttpRepository implements ResumeRepository {
  readonly kind = 'http' as const

  constructor(private baseUrl: string, private token?: string) {}

  private headers(): Record<string, string> {
    return {
      'Content-Type': 'application/json',
      ...(this.token ? { Authorization: `Bearer ${this.token}` } : {})
    }
  }

  async load(): Promise<ResumeData | null> {
    const res = await fetch(`${this.baseUrl}/resume`, { headers: this.headers() })
    if (res.status === 404) return null
    if (!res.ok) throw new Error(`加载失败：HTTP ${res.status}`)
    return normalizeResume(await res.json())
  }

  async save(data: ResumeData): Promise<void> {
    const res = await fetch(`${this.baseUrl}/resume`, {
      method: 'PUT',
      headers: this.headers(),
      body: JSON.stringify(data)
    })
    if (!res.ok) throw new Error(`保存失败：HTTP ${res.status}`)
  }

  async clear(): Promise<void> {
    await fetch(`${this.baseUrl}/resume`, { method: 'DELETE', headers: this.headers() })
  }
}

export function createRepository(): ResumeRepository {
  const api = (import.meta.env?.VITE_RESUME_API as string | undefined) || ''
  if (api) return new HttpRepository(api, (import.meta.env?.VITE_RESUME_TOKEN as string | undefined) || undefined)
  return new LocalStorageRepository()
}

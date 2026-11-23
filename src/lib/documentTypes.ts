import type { ResumeMeta, TechCategory, SelectedTech } from '@/types/resume'
import type { DesignTokens } from '@/types/design'

export interface DocEntry {
  title?: string
  subtitle?: string
  period?: string
  tags?: string[]
  bullets?: string[]
  text?: string
  link?: string
}

export interface DocSection {
  key: string
  title: string
  kind: 'entry' | 'text' | 'skills' | 'lines'
  entries: DocEntry[]
  techGroups?: { category: TechCategory; items: SelectedTech[]; raw: SelectedTech[] }[]
  tags?: string[]
  /** 用户自定义模块 */
  custom?: boolean
}

export interface ResumeDoc {
  name: string
  /** 姓名首字（徽标页眉用） */
  initials: string
  headline: string
  contacts: { label: string; value: string }[]
  contactLine: string
  years: string
  photo: string | null
  photoShape: 'square' | 'rounded' | 'circle'
  summary: string
  sections: DocSection[]
  skillLines: string[]
  skillTags: string[]
  techGroups: { category: TechCategory; items: SelectedTech[]; raw: SelectedTech[] }[]
  /** 解析后的排版令牌：预览 / PDF / DOCX 共用 */
  design: DesignTokens
  meta: ResumeMeta
}
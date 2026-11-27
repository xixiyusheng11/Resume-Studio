import { describe, expect, it } from 'vitest'
import { buildDocument, groupTechs, SECTION_TITLES } from '@/lib/documentModel'
import { buildMarkdown } from '@/lib/markdownBuilder'
import { buildPlainText } from '@/lib/plainTextBuilder'
import { createSampleResume } from '@/data/sampleResume'
import { DEFAULT_CONTACT_LABEL_FIELDS, type DesignTokens } from '@/types/design'
import { CAREERS } from '@/data/careers'
import { findTech } from '@/data/techCatalog'
import type { SectionKey } from '@/types/resume'

const resume = createSampleResume()
resume.skillLines = [
  { id: 'l1', text: '掌握 Java 服务端开发', source: 'x', edited: false },
  { id: 'l2', text: '熟悉 MySQL 数据库设计与常用 SQL 优化', source: 'y', edited: false }
]

describe('数据目录一致性', () => {
  it('每个岗位推荐的技术栈都存在于目录中', () => {
    for (const career of CAREERS) {
      for (const name of career.recommendedTech) {
        expect(findTech(name), `${career.label} -> ${name}`).toBeTruthy()
      }
    }
  })

  it('目录名使用规范大小写，别名/大小写不敏感查找可用', () => {
    expect(findTech('mysql')?.name).toBe('MySQL')
    expect(findTech('K8s')?.name).toBe('Kubernetes')
    expect(findTech('SpringBoot')?.name).toBe('Spring Boot')
    expect(findTech('不存在的技术')?.name).toBeUndefined()
  })
})

describe('文档模型', () => {
  it('按 meta.sectionOrder 输出章节，并过滤空章节', () => {
    const doc = buildDocument(resume)
    const keys = doc.sections.map((s) => s.key)
    expect(keys).toEqual(resume.meta.sectionOrder.filter((k) => keys.includes(k)))
    expect(keys).toContain('projects')
    expect(keys).toContain('skills')
  })

  it('章节使用标准标题，便于 ATS 识别', () => {
    const doc = buildDocument(resume)
    expect(doc.sections.map((s) => s.title)).toContain(SECTION_TITLES.education)
  })

  it('技术栈按分类分组', () => {
    const groups = groupTechs(resume.techs)
    expect(groups.some((g) => g.category.id === 'database')).toBe(true)
    expect(groups.every((g) => g.items.length > 0)).toBe(true)
  })

  it('只勾选技术栈、还没生成技能描述时，技术栈不会消失', () => {
    const doc = buildDocument({ ...resume, skillLines: [] })
    const skills = doc.sections.find((s) => s.key === 'skills')
    expect(skills, '技能节应保留').toBeTruthy()
    expect(skills!.entries).toHaveLength(0)
    expect(skills!.techGroups!.length).toBeGreaterThan(0)
    const names = resume.techs.map((t) => t.name)
    const md = buildMarkdown(doc)
    const text = buildPlainText(doc)
    for (const name of names) {
      expect(md, `Markdown 缺少 ${name}`).toContain(name)
      expect(text, `纯文本缺少 ${name}`).toContain(name)
    }
  })

  it('目录外的自定义技术栈也进入分组（导入的 JSON 常见）', () => {
    const groups = groupTechs([
      ...resume.techs,
      { name: '某内部框架', category: 'backend', proficiency: '熟悉' }
    ])
    const backend = groups.find((g) => g.category.id === 'backend')!
    expect(backend.items.map((i) => i.name)).toContain('某内部框架')
  })

  it('项目技术栈按逗号拆分为标签', () => {
    const doc = buildDocument(resume)
    const projects = doc.sections.find((s) => s.key === 'projects')!
    expect(projects.entries[0].tags).toContain('Redis')
  })

  it('showPhoto=false 时文档模型不携带照片', () => {
    const doc = buildDocument({ ...resume, meta: { ...resume.meta, showPhoto: false } })
    expect(doc.photo).toBeNull()
  })
})

describe('Markdown 导出', () => {
  const md = buildMarkdown(buildDocument(resume))

  it('一级标题是姓名，章节用二级标题', () => {
    expect(md.startsWith(`# ${resume.basic.name}`)).toBe(true)
    expect(md).toContain('## 专业技能')
    expect(md).toContain('## 项目经历')
  })

  it('要点导出为列表项，日期以行内 code 呈现', () => {
    expect(md).toMatch(/^[-•] |\n- /)
    expect(md).toContain('`[2023.07 – 至今]`')
  })

  it('技术栈标签用行内代码', () => {
    expect(md).toContain('`Spring Boot`')
  })

  it('不包含空的占位章节', () => {
    const empty = buildMarkdown(buildDocument({ ...resume, summary: '', awards: [] }))
    expect(empty).not.toContain(`## ${SECTION_TITLES.awards}`)
  })

  it('纯文本版本可粘贴进网申表单', () => {
    const text = buildPlainText(buildDocument(resume))
    expect(text).toContain('【专业技能】')
    expect(text).toContain(resume.basic.phone)
  })
})

describe('章节顺序可持久化', () => {
  it('未知 key 被丢弃，缺失 key 补齐到末尾', async () => {
    const { normalizeResume } = await import('@/services/repository')
    const fixed = normalizeResume({
      meta: { sectionOrder: ['projects', 'ghost' as SectionKey] },
      basic: { name: '张三' }
    })
    expect(fixed.meta.sectionOrder[0]).toBe('projects')
    expect(fixed.meta.sectionOrder).toContain('skills')
    expect(fixed.meta.sectionOrder.length).toBe(6)
  })
})

describe('联系方式字段标签逐个显隐', () => {
  const withTokens = (patch: Partial<DesignTokens>) =>
    buildDocument({ ...resume, meta: { ...resume.meta, overrides: { ...resume.meta.overrides, ...patch } } })

  it('总开关关闭时所有联系方式都不带标签', () => {
    const doc = withTokens({ showContactLabels: false })
    expect(doc.contacts.length).toBeGreaterThan(0)
    expect(doc.contacts.every((c) => !c.showLabel)).toBe(true)
  })

  it('总开关开启时默认全部带标签', () => {
    const doc = withTokens({ showContactLabels: true })
    expect(doc.contacts.every((c) => c.showLabel)).toBe(true)
  })

  it('单独关闭某个字段只隐藏该字段标签，内容仍然保留', () => {
    const doc = withTokens({
      showContactLabels: true,
      contactLabelFields: { ...DEFAULT_CONTACT_LABEL_FIELDS, phone: false }
    })
    const phone = doc.contacts.find((c) => c.label === '电话')
    expect(phone?.showLabel).toBe(false)
    expect(phone?.value).toBeTruthy()
    expect(doc.contacts.filter((c) => c.label !== '电话').every((c) => c.showLabel)).toBe(true)
  })
})

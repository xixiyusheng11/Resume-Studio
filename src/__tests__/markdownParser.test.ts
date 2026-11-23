import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { buildDocument } from '@/lib/documentModel'
import { buildMarkdown } from '@/lib/markdownBuilder'
import { parseResumeMarkdown } from '@/lib/markdownParser'
import { createSampleResume, SAMPLE_PERSONAS } from '@/data/sampleResume'
import { useResumeStore } from '@/stores/resume'

class MemoryStorage {
  private map = new Map<string, string>()
  getItem(k: string) {
    return this.map.has(k) ? this.map.get(k)! : null
  }
  setItem(k: string, v: string) {
    this.map.set(k, String(v))
  }
  removeItem(k: string) {
    this.map.delete(k)
  }
  clear() {
    this.map.clear()
  }
}

beforeAll(() => {
  const g = globalThis as unknown as Record<string, unknown>
  g.localStorage = new MemoryStorage()
  g.window = { setTimeout: () => 0, clearTimeout: () => undefined, localStorage: g.localStorage }
})

beforeEach(() => {
  ;(globalThis as unknown as { localStorage: MemoryStorage }).localStorage.clear()
  setActivePinia(createPinia())
})

const techKey = (t: { name: string; proficiency: string }) => `${t.name}|${t.proficiency}`
const stackTags = (s: string) => s.split(/[,，、/|]+/).map((x) => x.trim()).filter(Boolean).sort()

describe('Markdown 源码 -> 简历回写', () => {
  for (const persona of SAMPLE_PERSONAS) {
    it(`${persona.label} 示例往返解析不丢内容`, () => {
      const sample = createSampleResume(persona.id)
      const doc = buildDocument(sample)
      const plan = parseResumeMarkdown(buildMarkdown(doc), sample)

      expect(plan.warnings, plan.warnings.join('；')).toEqual([])
      expect(plan.sectionOrder).toEqual(doc.sections.map((s) => s.key))
      expect(plan.basic.name).toBe(sample.basic.name)
      expect(plan.basic.jobIntention ?? '').toBe(sample.basic.jobIntention)
      expect(plan.basic.phone ?? '').toBe(sample.basic.phone)
      expect(plan.basic.email ?? '').toBe(sample.basic.email)
      expect(plan.basic.city ?? '').toBe(sample.basic.city)
      expect(plan.basic.website ?? '').toBe(sample.basic.website)
      expect(plan.basic.github ?? '').toBe(sample.basic.github)
      expect(plan.basic.jobStatus ?? '').toBe(sample.basic.jobStatus)
      expect(plan.basic.expectedSalary ?? '').toBe(sample.basic.expectedSalary)
      expect(plan.basic.yearsOfExperience ?? '').toBe(sample.basic.yearsOfExperience)
      expect(plan.summary).toBe(sample.summary)

      expect(plan.techs.map(techKey).sort()).toEqual(sample.techs.map(techKey).sort())
      expect(plan.skillLines.map((l) => l.text)).toEqual(sample.skillLines.map((l) => l.text))
      expect(plan.skillTags.map((t) => t.label)).toEqual(sample.skillTags.map((t) => t.label))

      expect(plan.experiences.map(({ id: _i, ...rest }) => rest)).toEqual(
        sample.experiences.map(({ id: _i, ...rest }) => rest)
      )
      expect(plan.educations.map(({ id: _i, ...rest }) => rest)).toEqual(
        sample.educations.map(({ id: _i, ...rest }) => rest)
      )
      expect(plan.awards.map(({ id: _i, ...rest }) => rest)).toEqual(sample.awards.map(({ id: _i, ...rest }) => rest))

      expect(plan.projects.length).toBe(sample.projects.length)
      plan.projects.forEach((p, i) => {
        const src = sample.projects[i]
        expect(p.name).toBe(src.name)
        expect(p.role).toBe(src.role)
        expect(p.startDate).toBe(src.startDate)
        expect(p.endDate).toBe(src.endDate)
        expect(p.description).toBe(src.description)
        expect(p.highlights).toEqual(src.highlights)
        expect(p.link).toBe(src.link)
        expect(stackTags(p.techStack)).toEqual(stackTags(src.techStack))
      })

      expect(plan.customSections.length).toBe(sample.customSections.length)
      plan.customSections.forEach((cs, i) => {
        const src = sample.customSections[i]
        expect(cs.title).toBe(src.title)
        expect(cs.kind).toBe(src.kind)
        expect(cs.items.map(({ id: _i, ...rest }) => rest)).toEqual(src.items.map(({ id: _i, ...rest }) => rest))
      })
    })
  }

  it('非法熟练度回退为「熟悉」并给出提醒', () => {
    const sample = createSampleResume()
    const plan = parseResumeMarkdown('# 测试\n\n## 专业技能\n\n- **编程语言**：Java（大神）\n', sample)
    expect(plan.techs[0]).toMatchObject({ name: 'Java', proficiency: '熟悉' })
    expect(plan.warnings.length).toBeGreaterThan(0)
  })

  it('store.applyMarkdown 回写内容、隐藏被删模块、保留排版且可撤销', () => {
    const store = useResumeStore()
    const sample = createSampleResume('backend')
    store.importJson(JSON.stringify(sample))
    const designId = store.data.meta.designId
    const originalName = store.data.basic.name

    let md = buildMarkdown(store.doc).replace(/^# .*$/m, '# 测试改名')
    const lines = md.split('\n')
    const start = lines.findIndex((l) => l.startsWith('## 荣誉奖项'))
    const next = lines.findIndex((l, j) => j > start && l.startsWith('## '))
    const end = next === -1 ? lines.length : next
    md = [...lines.slice(0, start), ...lines.slice(end)].join('\n')
    md += '\n## 证书清单\n\n- 软件设计师：2023 年取得\n'

    const plan = store.applyMarkdown(md)
    expect(plan.warnings).toEqual([])
    expect(store.data.basic.name).toBe('测试改名')
    expect(store.data.meta.hidden).toContain('awards')
    expect(store.data.meta.designId).toBe(designId)
    const added = store.data.customSections.find((s) => s.title === '证书清单')
    expect(added?.kind).toBe('list')
    expect(added?.items[0]).toMatchObject({ title: '软件设计师', detail: '2023 年取得' })
    expect(store.doc.sections.some((s) => s.title === '证书清单')).toBe(true)

    store.undo()
    expect(store.data.basic.name).toBe(originalName)
    expect(store.data.meta.hidden).not.toContain('awards')
  })

  it('没有任何模块标题时拒绝应用', () => {
    const store = useResumeStore()
    store.importJson(JSON.stringify(createSampleResume()))
    expect(() => store.applyMarkdown('# 只有姓名\n')).toThrow()
  })
})
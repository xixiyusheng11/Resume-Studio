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

describe('MD 源码的空格与带标签联系方式', () => {
  it('整行带标签联系方式逐项解析，不产生提醒', () => {
    const sample = createSampleResume()
    const md = [
      '# 张三',
      '',
      '**前端开发工程师 ｜ 3年**',
      '',
      '电话：13800000000 ｜ 邮箱：zs@example.com ｜ 城市：上海 ｜ 求职状态：应届毕业生 ｜ 期望薪资：20K ｜ 个人网站：zs.dev ｜ GitHub：github.com/zs',
      '',
      '---',
      '',
      '## 自我评价',
      '',
      '可以。'
    ].join('\n')
    const plan = parseResumeMarkdown(md, sample)
    expect(plan.warnings, plan.warnings.join('；')).toEqual([])
    expect(plan.basic).toMatchObject({
      name: '张三',
      jobIntention: '前端开发工程师',
      yearsOfExperience: '3年',
      phone: '13800000000',
      email: 'zs@example.com',
      city: '上海',
      jobStatus: '应届毕业生',
      expectedSalary: '20K',
      website: 'zs.dev',
      github: 'github.com/zs'
    })
  })

  it('无法识别的标签按冒号后的内容归类并提醒', () => {
    const sample = createSampleResume()
    const plan = parseResumeMarkdown('# 李四\n\n微信：https://wx.example.com/a\n\n## 自我评价\n\nx\n', sample)
    expect(plan.warnings.join('；')).toContain('无法识别字段「微信」')
    expect(plan.basic.website).toBe('https://wx.example.com/a')
  })

  it('正文 / 要点 / 技能句 / 自定义条目的空格原样保留并进入导出', () => {
    const store = useResumeStore()
    store.importJson(JSON.stringify(createSampleResume()))
    const md = [
      '# 王五',
      '',
      '## 自我评价',
      '',
      '主导  3 个项目（核心作者）',
      '',
      '## 工作 / 实习经历',
      '',
      '### A 公司 · 后端  ` [2020-01 – 至今] `',
      '',
      '- 负责  A 模块  与 B 模块',
      '',
      '## 专业技能',
      '',
      '- 熟悉  Vue  与  TypeScript',
      '',
      '## 证书清单',
      '',
      '- 软件设计师：  2023 年取得',
      ''
    ].join('\n')
    store.applyMarkdown(md)
    expect(store.data.summary).toBe('主导  3 个项目（核心作者）')
    expect(store.data.experiences[0].bullets).toEqual(['负责  A 模块  与 B 模块'])
    expect(store.data.skillLines[0].text).toBe('熟悉  Vue  与  TypeScript')
    const custom = store.data.customSections.find((s) => s.title === '证书清单')
    expect(custom?.items[0]).toMatchObject({ title: '软件设计师', detail: '  2023 年取得' })

    const rebuilt = buildMarkdown(store.doc)
    expect(rebuilt).toContain('主导  3 个项目（核心作者）')
    expect(rebuilt).toContain('- 负责  A 模块  与 B 模块')
    expect(rebuilt).toContain('- 熟悉  Vue  与  TypeScript')
  })

  it('要点行首空格、条目正文多空格与空行分段在文档模型和再次导出中原样保留', () => {
    const store = useResumeStore()
    store.importJson(JSON.stringify(createSampleResume()))
    const md = [
      '# 周四',
      '',
      '## 工作 / 实习经历',
      '',
      '### A 公司 · 后端  `[2020-01 – 至今]`',
      '',
      '-   负责  A 模块  与 B 模块',
      '',
      '## 项目经历',
      '',
      '### 调度平台 · 核心开发  `[2024-01 – 2024-06]`',
      '',
      '  第一段  描述',
      '',
      '第二段 说明',
      '',
      '**技术栈**：`Redis`',
      '',
      '- 成果  一',
      '',
      '## 教育背景',
      '',
      '### 某大学 · 本科 · 软件工程  `[2018-09 – 2022-06]`',
      '',
      '  GPA 3.7/4.0   专业前 5%',
      '',
      '## 证书清单',
      '',
      '-   软件设计师：  2023 年取得',
      ''
    ].join('\n')
    store.applyMarkdown(md)

    expect(store.data.experiences[0].bullets).toEqual(['  负责  A 模块  与 B 模块'])
    expect(store.data.projects[0].description).toBe('  第一段  描述\n\n第二段 说明')
    expect(store.data.educations[0].detail).toBe('  GPA 3.7/4.0   专业前 5%')

    // 文档模型（预览 / 导出消费的同一份结构）不裁剪行首空格，保留正文空行
    const doc = store.doc
    expect(doc.sections.find((s) => s.key === 'experience')!.entries[0].bullets).toEqual(['  负责  A 模块  与 B 模块'])
    expect(doc.sections.find((s) => s.key === 'projects')!.entries[0].text).toBe('  第一段  描述\n\n第二段 说明')
    expect(doc.sections.find((s) => s.key === 'education')!.entries[0].text).toBe('  GPA 3.7/4.0   专业前 5%')
    expect(doc.sections.find((s) => s.title === '证书清单')!.entries[0].text).toBe('  软件设计师：  2023 年取得')
    expect(store.data.customSections.find((s) => s.title === '证书清单')?.items[0]).toMatchObject({
      title: '  软件设计师',
      detail: '  2023 年取得'
    })

    // 应用后重新生成的 MD 源码与输入一致，再次解析不丢空格 / 空行
    const rebuilt = buildMarkdown(doc)
    expect(rebuilt).toContain('-   负责  A 模块  与 B 模块')
    expect(rebuilt).toContain('  第一段  描述\n\n第二段 说明')
    expect(rebuilt).toContain('  GPA 3.7/4.0   专业前 5%')
    expect(rebuilt).toContain('-   软件设计师：  2023 年取得')
    const again = parseResumeMarkdown(rebuilt, store.data)
    expect(again.experiences[0].bullets).toEqual(['  负责  A 模块  与 B 模块'])
    expect(again.projects[0].description).toBe('  第一段  描述\n\n第二段 说明')
    expect(again.educations[0].detail).toBe('  GPA 3.7/4.0   专业前 5%')
  })

  it('求职状态不在预设选项内时原样写入并提醒', () => {
    const sample = createSampleResume()
    const plan = parseResumeMarkdown('# 赵六\n\n求职状态：看看机会\n\n## 自我评价\n\nx\n', sample)
    expect(plan.basic.jobStatus).toBe('看看机会')
    expect(plan.warnings.join('；')).toContain('不在预设选项内')
  })

  it('删掉带标签栏目会隐藏该栏目并清空值，重新写上即恢复展示', () => {
    const store = useResumeStore()
    store.importJson(JSON.stringify(createSampleResume('backend')))
    const md = buildMarkdown(store.doc)
    expect(md).toContain('求职状态：')
    const reduced = md.replace(/\s*｜\s*求职状态：[^｜\n]*/, '')
    expect(reduced).not.toContain('求职状态：')

    const plan = store.applyMarkdown(reduced)
    expect(plan.warnings.join('；')).toContain('已移除「求职状态」')
    expect(store.data.meta.fields.jobStatus).toBe(false)
    expect(store.data.basic.jobStatus).toBe('')
    expect(store.doc.contacts.some((c) => c.label === '求职状态')).toBe(false)

    store.applyMarkdown(reduced.replace('邮箱：', '求职状态：应届毕业生 ｜ 邮箱：'))
    expect(store.data.meta.fields.jobStatus).toBe(true)
    expect(store.data.basic.jobStatus).toBe('应届毕业生')
    expect(store.doc.contacts.some((c) => c.label === '求职状态')).toBe(true)
  })

  it('整行联系方式删除后不再展示任何联系栏目', () => {
    const store = useResumeStore()
    store.importJson(JSON.stringify(createSampleResume('backend')))
    const stripped = buildMarkdown(store.doc)
      .split('\n')
      .filter((l) => !/^(电话|手机|邮箱|城市|现居|求职状态|期望薪资|薪资|个人网站|网站|主页|GitHub|github)：/.test(l))
      .join('\n')
    store.applyMarkdown(stripped)
    expect(store.doc.contacts.length).toBe(0)
    expect(store.data.meta.fields.phone).toBe(false)
    expect(store.data.meta.fields.email).toBe(false)
    expect(store.data.basic.email).toBe('')
    // 模块正文不受影响
    expect(store.doc.sections.length).toBeGreaterThan(0)
  })

  it('老格式无标签联系行只猜归类，不动任何栏目开关', () => {
    const store = useResumeStore()
    store.importJson(JSON.stringify(createSampleResume('backend')))
    const fieldsBefore = { ...store.data.meta.fields }
    const legacy = ['# 旧格式', '', '13800000000 ｜ old@example.com ｜ 北京', '', '---', '', '## 自我评价', '', 'x'].join('\n')
    store.applyMarkdown(legacy)
    expect(store.data.basic.email).toBe('old@example.com')
    expect(store.data.basic.phone).toBe('13800000000')
    expect(store.data.meta.fields).toEqual(fieldsBefore)
    expect(store.doc.contacts.some((c) => c.label === '求职状态')).toBe(fieldsBefore.jobStatus !== false)
  })

  it('标题行删掉「｜ 年限」即隐藏工作年限，补回即恢复', () => {
    const store = useResumeStore()
    store.importJson(JSON.stringify(createSampleResume('backend')))
    const md = buildMarkdown(store.doc)
    const noYears = md.replace(/^(\*\*[^*｜]+)\s*｜\s*[^*｜]+(\*\*)$/m, '$1$2')
    expect(noYears).not.toBe(md)
    store.applyMarkdown(noYears)
    expect(store.data.meta.fields.years).toBe(false)
    expect(store.data.basic.yearsOfExperience).toBe('')

    store.applyMarkdown(noYears.replace(/^(\*\*[^*｜]+)(\*\*)$/m, '$1 ｜ 5年$2'))
    expect(store.data.meta.fields.years).toBe(true)
    expect(store.data.basic.yearsOfExperience).toBe('5年')
  })
})
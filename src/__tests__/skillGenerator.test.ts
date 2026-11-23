import { describe, expect, it } from 'vitest'
import { generateSkillLines, mergeSkillLines, recommendedForCareer, techSentence } from '@/lib/skillGenerator'
import type { SelectedTech, SkillLine } from '@/types/resume'

const backendTechs: SelectedTech[] = [
  { name: 'Python', category: 'language', proficiency: '熟悉' },
  { name: 'FastAPI', category: 'backend', proficiency: '掌握' },
  { name: 'MySQL', category: 'database', proficiency: '熟悉' },
  { name: 'Redis', category: 'database', proficiency: '了解' },
  { name: 'Docker', category: 'devops', proficiency: '熟悉' },
  { name: 'Kubernetes', category: 'devops', proficiency: '熟悉' },
  { name: 'Git', category: 'devops', proficiency: '掌握' }
]

describe('技能描述生成', () => {
  it('覆盖需求示例：Python + FastAPI 组合句', () => {
    const lines = generateSkillLines('backend', backendTechs)
    const text = lines.map((l) => l.text).join('\n')
    expect(text).toContain('Python 后端开发')
    expect(text).toContain('FastAPI / Django 构建 RESTful 接口')
  })

  it('MySQL 生成数据库设计与 SQL 优化描述', () => {
    const lines = generateSkillLines('backend', backendTechs)
    expect(lines.some((l) => l.text.includes('MySQL 数据库设计与常用 SQL 优化'))).toBe(true)
  })

  it('熟练度会影响句子开头的用词', () => {
    expect(techSentence({ name: 'Redis', category: 'database', proficiency: '了解' })).toMatch(/^了解 Redis/)
    expect(techSentence({ name: 'Git', category: 'devops', proficiency: '掌握' })).toMatch(/^掌握 Git/)
  })

  it('每个技术栈最多产出两条组合句，不重复输出同一能力', () => {
    const lines = generateSkillLines('backend', backendTechs)
    const sources = lines.map((l) => l.source)
    expect(new Set(sources).size).toBe(sources.length)
  })

  it('岗位不匹配时不产出该岗位专属句', () => {
    const lines = generateSkillLines('design', [
      { name: 'Java', category: 'language', proficiency: '掌握' },
      { name: 'Spring Boot', category: 'backend', proficiency: '掌握' }
    ])
    expect(lines.some((l) => l.text.includes('Java 服务端开发'))).toBe(false)
    // 但通用句仍然会生成，避免技能栏空白
    expect(lines.length).toBeGreaterThan(0)
  })

  it('非技术岗按自身推荐技能生成描述，不混入后端话术', () => {
    const rec = recommendedForCareer('medical')
    const lines = generateSkillLines('medical', rec.techs)
    const text = lines.map((l) => l.text).join('\n')
    expect(text).toContain('临床诊疗规范与病历书写')
    for (const kw of ['Spring Boot', 'MySQL', 'Redis', 'Kafka', '高并发', '微服务']) {
      expect(text).not.toContain(kw)
    }
    expect(rec.techs.some((t) => ['Java', 'Spring Boot', 'MySQL'].includes(t.name))).toBe(false)
  })

  it('重新生成保留用户手工编辑过的句子', () => {
    const generated = generateSkillLines('backend', backendTechs)
    const manual: SkillLine[] = [{ id: 'man_1', text: '自己补充的一条能力描述', source: 'manual', edited: true }]
    const merged = mergeSkillLines([...manual, ...generated], generateSkillLines('backend', backendTechs))
    expect(merged.some((l) => l.text === '自己补充的一条能力描述')).toBe(true)
  })
})

describe('岗位推荐', () => {
  it('所有推荐技术栈都能在目录中找到', () => {
    const ids = ['backend', 'frontend', 'fullstack', 'mobile', 'qa', 'devops', 'data', 'algorithm', 'pm', 'design']
    for (const id of ids) {
      const rec = recommendedForCareer(id)
      expect(rec.techs.length).toBeGreaterThan(2)
      rec.techs.forEach((t) => expect(t.name).toBeTruthy())
    }
  })

  it('未知岗位返回空推荐而不是抛错', () => {
    expect(recommendedForCareer('unknown')).toEqual({ techs: [], tags: [] })
  })
})

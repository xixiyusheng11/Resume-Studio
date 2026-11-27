import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { inflateRawSync } from 'node:zlib'
import { createPinia, setActivePinia } from 'pinia'
import { DESIGNS, DESIGN_GROUPS, DESIGN_INDEX, DEFAULT_DESIGN_ID, designsForCareer, getDesign } from '@/data/designs'
import { CAREERS, CAREER_INDEX } from '@/data/careers'
import { createSampleResume, personaForCareer, SAMPLE_PERSONAS } from '@/data/sampleResume'
import { findTech } from '@/data/techCatalog'
import { buildDocument } from '@/lib/documentModel'
import { buildMarkdown } from '@/lib/markdownBuilder'
import { buildPlainText } from '@/lib/plainTextBuilder'
import { buildDocxBlob } from '@/lib/docxBuilder'
import { normalizeResume, STORAGE_KEY } from '@/services/repository'
import {
  BASE_TOKENS,
  diffTokens,
  presetTokens,
  randomizeTokens,
  resolveDesign,
  sanitizeOverrides
} from '@/utils/design'
import { useResumeStore } from '@/stores/resume'
import { DEFAULT_CONTACT_LABEL_FIELDS } from '@/types/design'
import type { ResumeData } from '@/types/resume'
import { BUILTIN_SECTIONS } from '@/types/resume'

/* node 环境下补齐浏览器 API：store 的自动保存与本机存储都走这两个入口 */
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
  g.window = {
    setTimeout: () => 0,
    clearTimeout: () => undefined,
    localStorage: g.localStorage
  }
})

beforeEach(() => {
  ;(globalThis as unknown as { localStorage: MemoryStorage }).localStorage.clear()
  setActivePinia(createPinia())
})

function zipEntry(bytes: Uint8Array, wanted: string): string {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const dec = new TextDecoder()
  let offset = 0
  while (offset + 30 <= bytes.length) {
    if (view.getUint32(offset, true) !== 0x04034b50) break
    const method = view.getUint16(offset + 8, true)
    const compressedSize = view.getUint32(offset + 18, true)
    const nameLen = view.getUint16(offset + 26, true)
    const extraLen = view.getUint16(offset + 28, true)
    const name = dec.decode(bytes.subarray(offset + 30, offset + 30 + nameLen))
    const dataStart = offset + 30 + nameLen + extraLen
    if (name === wanted) {
      const raw = bytes.subarray(dataStart, dataStart + compressedSize)
      return method === 0 ? dec.decode(raw) : inflateRawSync(raw).toString('utf8')
    }
    offset = dataStart + compressedSize
  }
  throw new Error(`zip 中未找到 ${wanted}`)
}

async function docxText(data: ResumeData): Promise<string> {
  const blob = await buildDocxBlob(buildDocument(data))
  const xml = zipEntry(new Uint8Array(await blob.arrayBuffer()), 'word/document.xml')
  return xml.replace(/<[^>]+>/g, '')
}

/** 内容指纹：模板切换只允许影响排版，不允许影响这些字段 */
function contentOf(data: ResumeData) {
  const { basic, careerId, techs, skillTags, skillLines, educations, experiences, projects, awards, customSections, summary } = data
  return JSON.stringify({ basic, careerId, techs, skillTags, skillLines, educations, experiences, projects, awards, customSections, summary })
}

describe('模板库覆盖度', () => {
  it('至少 20 套模板，id 唯一且都能解析出完整令牌', () => {
    expect(DESIGNS.length).toBeGreaterThanOrEqual(20)
    expect(new Set(DESIGNS.map((d) => d.id)).size).toBe(DESIGNS.length)
    for (const preset of DESIGNS) {
      const tokens = presetTokens(preset)
      expect(Object.keys(tokens).sort(), preset.id).toEqual(Object.keys(BASE_TOKENS).sort())
      expect(tokens.fontSize).toBeGreaterThanOrEqual(7)
      expect(tokens.margin).toBeGreaterThanOrEqual(0)
      expect(preset.label.trim().length).toBeGreaterThan(0)
      expect(preset.desc.trim().length).toBeGreaterThan(0)
    }
  })

  it('八个分组都有模板，每个职业都能匹配到推荐模板', () => {
    for (const group of DESIGN_GROUPS) {
      expect(DESIGNS.some((d) => d.group === group), `分组「${group}」没有模板`).toBe(true)
    }
    for (const career of CAREERS) {
      expect(designsForCareer(career.id).length, `职业「${career.label}」没有匹配模板`).toBeGreaterThan(0)
    }
  })

  it('模板声明的职业 id 都真实存在，单栏标记与版式一致', () => {
    for (const preset of DESIGNS) {
      for (const id of preset.careers) expect(CAREER_INDEX[id], `${preset.id} -> ${id}`).toBeTruthy()
      const layout = presetTokens(preset).layout
      const sideLike = layout === 'sidebar-left' || layout === 'sidebar-right'
      expect(preset.singleColumn, `${preset.id} 单栏标记`).toBe(!sideLike)
      if (preset.suggestedOrder) {
        for (const key of preset.suggestedOrder) {
          expect(BUILTIN_SECTIONS as string[], `${preset.id} 推荐顺序里的 ${key}`).toContain(key)
        }
      }
    }
  })

  it('默认模板存在，旧版四个模板 id 都能迁移', () => {
    expect(getDesign(DEFAULT_DESIGN_ID)).toBeTruthy()
    for (const legacy of ['minimal', 'professional', 'tech', 'dual']) {
      const fixed = normalizeResume({ meta: { templateId: legacy } })
      expect(DESIGN_INDEX[fixed.meta.designId], `旧 id ${legacy}`).toBeTruthy()
    }
  })

  it('所有示例人格都带自定义模块，且模块出现在顺序里', () => {
    for (const persona of SAMPLE_PERSONAS) {
      const sample = createSampleResume(persona.id)
      expect(sample.customSections.length, persona.id).toBeGreaterThan(0)
      const doc = buildDocument(sample)
      for (const custom of sample.customSections) {
        expect(sample.meta.sectionOrder).toContain(custom.id)
        expect(doc.sections.some((s) => s.key === custom.id), `${persona.id} 缺少 ${custom.title}`).toBe(true)
      }
    }
  })
})

describe('令牌解析与清洗', () => {
  it('优先级：用户 overrides > meta 平铺字段 > 模板预设', () => {
    const preset = DESIGNS[0]
    const base = presetTokens(preset)
    const meta = {
      ...createSampleResume().meta,
      designId: preset.id,
      fontSize: base.fontSize + 1,
      overrides: { fontSize: 12.5, bulletGlyph: 'star' as const }
    }
    const resolved = resolveDesign(meta, DESIGN_INDEX)
    expect(resolved.fontSize).toBe(12.5)
    expect(resolved.bulletGlyph).toBe('star')
    expect(resolved.layout).toBe(base.layout)
  })

  it('非法或越界的 override 被丢弃 / 收敛到可读范围', () => {
    const clean = sanitizeOverrides({
      fontSize: 999,
      lineHeight: 'abc',
      margin: -20,
      layout: 'hologram',
      bulletGlyph: 'star',
      themeColor: 'not-a-color',
      sidebarSections: ['skills', 42, null],
      unknownKey: 1
    })
    expect(clean.fontSize).toBe(18)
    expect(clean.lineHeight).toBeUndefined()
    expect(clean.margin).toBe(0)
    expect(clean.layout).toBeUndefined()
    expect(clean.bulletGlyph).toBe('star')
    expect(clean.sidebarSections).toEqual(['skills'])
    expect('unknownKey' in clean).toBe(false)
    expect(typeof clean.themeColor).toBe('string')
  })

  it('随机灵感只产出可读范围内的取值，且不改版式', () => {
    for (let i = 0; i < 40; i++) {
      const current = presetTokens(DESIGNS[i % DESIGNS.length])
      const patch = randomizeTokens(current)
      const merged = { ...current, ...patch }
      expect(merged.fontSize).toBeGreaterThanOrEqual(9)
      expect(merged.fontSize).toBeLessThanOrEqual(12)
      expect(merged.lineHeight).toBeGreaterThanOrEqual(1.3)
      expect(merged.lineHeight).toBeLessThanOrEqual(1.8)
      expect(merged.margin).toBeGreaterThanOrEqual(12)
      expect(merged.margin).toBeLessThanOrEqual(18)
      expect(merged.layout).toBe(current.layout)
      expect(sanitizeOverrides(patch)).toEqual(patch)
    }
  })

  it('差量保存只记录改动过的令牌', () => {
    const base = presetTokens(DESIGNS[0])
    const diff = diffTokens({ ...base, fontSize: base.fontSize + 1, sidebarSections: [...base.sidebarSections] }, base)
    expect(Object.keys(diff)).toEqual(['fontSize'])
  })
})

describe('个性化不丢内容', () => {
  it('遍历全部模板切换，内容字段与文档结构完全不变', () => {
    const store = useResumeStore()
    store.loadSample('backend')
    const before = contentOf(store.data)
    const sectionsBefore = JSON.stringify(store.doc.sections)
    for (const preset of DESIGNS) {
      store.setDesign(preset.id)
      expect(store.data.meta.designId).toBe(preset.id)
      expect(contentOf(store.data), `切换到 ${preset.id} 后内容变了`).toBe(before)
      expect(JSON.stringify(store.doc.sections), `切换到 ${preset.id} 后章节变了`).toBe(sectionsBefore)
    }
  })

  it('保留个性化时切换模板会带着改动走，关闭后回到模板默认', () => {
    const store = useResumeStore()
    store.loadSample('product')
    store.setDesignToken({ fontSize: 12, bulletGlyph: 'arrow', themeColor: '#be185d' })
    expect(store.personalizationCount).toBe(3)
    expect(store.design.fontSize).toBe(12)
    expect(store.data.meta.fontSize).toBe(12)

    const target = DESIGNS.find((d) => d.id !== store.data.meta.designId)!
    store.setDesign(target.id)
    expect(store.design.fontSize).toBe(12)
    expect(store.design.bulletGlyph).toBe('arrow')

    store.setKeepPersonalization(false)
    store.setDesign(DESIGNS.find((d) => d.id !== target.id)!.id)
    expect(store.personalizationCount).toBe(0)
    expect(store.design.fontSize).toBe(presetTokens(getDesign(store.data.meta.designId)).fontSize)
  })

  it('恢复默认只清排版，不动内容与模块设置', () => {
    const store = useResumeStore()
    store.loadSample('design')
    store.renameSection('projects', '代表作品')
    store.toggleSectionHidden('awards', true)
    store.toggleField('expectedSalary', false)
    store.setDesignToken({ margin: 22, titleStyle: 'boxed' })
    store.resetDesign()
    expect(store.personalizationCount).toBe(0)
    expect(store.data.meta.titles.projects).toBe('代表作品')
    expect(store.data.meta.hidden).toContain('awards')
    expect(store.data.meta.fields.expectedSalary).toBe(false)
    expect(store.data.basic.name).toBe('苏晚')
  })

  it('我的样式可以保存、应用、改名与删除', () => {
    const store = useResumeStore()
    store.loadSample('finance')
    store.setDesignToken({ fontSize: 11.5, themeColor: '#0f766e', divider: 'double' })
    const saved = store.savePreset('财务专用')
    expect(saved.tokens.fontSize).toBe(11.5)
    expect(saved.tokens.layout).toBeUndefined()

    store.resetDesign()
    expect(store.design.fontSize).not.toBe(11.5)
    store.applyPreset(saved.id)
    expect(store.design.fontSize).toBe(11.5)
    expect(store.design.divider).toBe('double')
    expect(store.data.meta.designId).toBe(saved.baseId)

    store.renamePreset(saved.id, 'FP&A 版式')
    expect(store.data.meta.presets[0].name).toBe('FP&A 版式')
    store.renamePreset(saved.id, '   ')
    expect(store.data.meta.presets[0].name).toBe('FP&A 版式')
    expect(store.undo()).toContain('重命名样式')
    expect(store.data.meta.presets[0].name).toBe('财务专用')
    store.renamePreset(saved.id, 'FP&A 版式')
    store.deletePreset(saved.id)
    expect(store.data.meta.presets).toHaveLength(0)
    expect(store.undo()).toContain('删除样式')
    expect(store.data.meta.presets).toHaveLength(1)
  })
})

describe('模块与字段级个性化贯穿所有出口', () => {
  it('自定义模块（条目式 / 逐条式）进入 Markdown、纯文本与 DOCX', async () => {
    const store = useResumeStore()
    store.loadSample('backend')
    const entryId = store.addCustomSection('专利成果', 'entry', [
      { title: '一种订单幂等控制方法', subtitle: '国家发明专利', period: '2024.05', detail: '已授权，专利号 CN2024XXXX' }
    ])
    const listId = store.addCustomSection('语言能力', 'list', [{ title: '英语', detail: 'CET-6，可阅读英文技术文档' }])
    store.addCustomItem(listId)
    const items = store.data.customSections.find((s) => s.id === listId)!.items
    store.patchCustomItem(listId, items[1].id, { title: '日语', detail: 'N2，可日常沟通' })

    const data = store.data
    const md = buildMarkdown(buildDocument(data))
    const text = buildPlainText(buildDocument(data))
    const word = await docxText(data)
    for (const out of [md, text, word]) {
      expect(out).toContain('专利成果')
      expect(out).toContain('一种订单幂等控制方法')
      expect(out).toContain('语言能力')
      expect(out).toContain('CET-6')
      expect(out).toContain('N2')
    }
    expect(entryId.startsWith('custom:')).toBe(true)

    store.removeCustomSection(entryId)
    expect(store.data.meta.sectionOrder).not.toContain(entryId)
    expect(buildMarkdown(buildDocument(store.data))).not.toContain('专利成果')
    expect(store.undo()).toContain('删除模块')
    expect(buildMarkdown(buildDocument(store.data))).toContain('专利成果')
  })

  it('模块改名与隐藏同步到三种导出', async () => {
    const store = useResumeStore()
    store.loadSample('backend')
    store.renameSection('experience', '职业履历')
    store.toggleSectionHidden('awards', true)
    const data = store.data
    const md = buildMarkdown(buildDocument(data))
    const text = buildPlainText(buildDocument(data))
    const word = await docxText(data)
    for (const out of [md, text, word]) {
      expect(out).toContain('职业履历')
      expect(out).not.toContain('ACM-ICPC 区域赛银奖')
    }
    store.toggleSectionHidden('awards', false)
    expect(buildMarkdown(buildDocument(store.data))).toContain('ACM-ICPC 区域赛银奖')
  })

  it('字段显隐影响联系方式与照片', () => {
    const store = useResumeStore()
    store.loadSample('backend')
    store.updateBasic({ photo: 'data:image/jpeg;base64,AAAA' })
    // 技术岗模板默认不放照片，先打开显示开关
    store.setDesignToken({ photoShow: true, photoPosition: 'header-right' })
    expect(buildDocument(store.data).photo).toBeTruthy()
    store.toggleField('phone', false)
    store.toggleField('photo', false)
    const doc = buildDocument(store.data)
    expect(doc.photo).toBeNull()
    expect(doc.contacts.some((c) => c.label === '电话')).toBe(false)
    const md = buildMarkdown(doc)
    expect(md).not.toContain(store.data.basic.phone)
    expect(buildPlainText(doc)).not.toContain(store.data.basic.phone)
    store.setDesignToken({ photoPosition: 'none' })
    store.toggleField('photo', true)
    expect(buildDocument(store.data).photo).toBeNull()
  })

  it('模块拖拽排序与推荐顺序都保留自定义模块', () => {
    const store = useResumeStore()
    store.loadSample('backend')
    const customId = store.data.customSections[0].id
    store.reorderSection(customId, 'skills')
    expect(store.data.meta.sectionOrder.indexOf(customId)).toBeLessThan(store.data.meta.sectionOrder.indexOf('skills'))
    const ok = store.applySuggestedOrder()
    expect(ok).toBe(true)
    expect(store.data.meta.sectionOrder).toContain(customId)
    expect(new Set(store.data.meta.sectionOrder).size).toBe(store.data.meta.sectionOrder.length)
  })
})

describe('撤销与持久化', () => {
  it('连续排版调整合并为一次撤销，显隐操作各自可撤销', () => {
    const store = useResumeStore()
    store.loadSample('backend')
    store.dismissUndo()
    store.setDesignToken({ fontSize: 11 })
    store.setDesignToken({ fontSize: 11.2 })
    expect(store.history.length).toBe(1)
    store.toggleSectionHidden('awards', true)
    expect(store.lastUndoable?.label).toContain('隐藏模块')
    store.undo()
    expect(store.data.meta.hidden).not.toContain('awards')
    expect(store.lastUndoable?.label).toBe('调整排版')
    store.undo()
    expect(store.design.fontSize).toBe(presetTokens(getDesign(store.data.meta.designId)).fontSize)
    store.toggleField('phone', false)
    expect(store.lastUndoable?.label).toContain('隐藏字段')
    store.undo()
    expect(store.data.meta.fields.phone).toBe(true)
  })

  it('删除经历后可以撤销，Ctrl+Z 走的同一条路径', () => {
    const store = useResumeStore()
    store.loadSample('backend')
    store.dismissUndo()
    const id = store.data.experiences[0].id
    store.removeRow('experiences', id)
    expect(store.data.experiences.find((e) => e.id === id)).toBeUndefined()
    expect(store.lastUndoable?.label).toContain('删除')
    expect(store.undo()).toBeTruthy()
    expect(store.data.experiences[0].id).toBe(id)
    expect(store.lastUndoable).toBeNull()
  })

  it('草稿写入本机存储并能原样读回（含个性化与自定义模块）', async () => {
    const store = useResumeStore()
    store.loadSample('product')
    store.setDesignToken({ fontSize: 11, themeColor: '#6d28d9' })
    store.addCustomSection('方法论', 'list', [{ title: '需求管理', detail: 'KANO + RICE' }])
    await store.flushSave()

    const raw = (globalThis as unknown as { localStorage: MemoryStorage }).localStorage.getItem(STORAGE_KEY)
    expect(raw).toBeTruthy()
    const restored = normalizeResume(JSON.parse(raw!))
    expect(restored.basic.name).toBe('沈亦舟')
    expect(restored.meta.overrides.fontSize).toBe(11)
    expect(restored.customSections.some((s) => s.title === '方法论')).toBe(true)
    expect(buildDocument(restored).design.themeColor).toBe('#6d28d9')
  })

  it('导入外部 JSON 时清洗非法令牌、补齐模块顺序、保留我的样式', () => {
    const store = useResumeStore()
    store.loadSample('backend')
    store.savePreset('本机样式')
    const external = {
      basic: { name: '外部候选人', phone: '130-0000-0000' },
      meta: {
        templateId: 'minimal',
        overrides: { fontSize: 400, layout: 'nope' },
        sectionOrder: ['projects', 'ghost'],
        hidden: ['awards', 'ghost'],
        fields: { phone: false, hacker: true }
      },
      customSections: [{ id: 'sec-1', title: '证书', kind: 'list', items: [{ title: 'PMP' }] }]
    }
    const parsed = store.importJson(JSON.stringify(external))
    expect(parsed.basic.name).toBe('外部候选人')
    expect(DESIGN_INDEX[parsed.meta.designId]).toBeTruthy()
    expect(parsed.meta.overrides.fontSize).toBe(18)
    expect(parsed.meta.overrides.layout).toBeUndefined()
    expect(parsed.meta.sectionOrder).not.toContain('ghost')
    expect(parsed.meta.sectionOrder).toContain('custom:sec-1')
    expect(parsed.meta.hidden).toEqual(['awards'])
    expect(parsed.meta.fields.phone).toBe(false)
    expect('hacker' in parsed.meta.fields).toBe(false)
    expect(parsed.meta.presets.some((p) => p.name === '本机样式')).toBe(true)
    expect(buildMarkdown(buildDocument(parsed))).toContain('PMP')
  })

  it('清空草稿保留我的样式，并且可以撤销', () => {
    const store = useResumeStore()
    store.loadSample('finance')
    store.savePreset('保留我')
    store.clearAll()
    expect(store.data.basic.name).toBe('')
    expect(store.data.meta.presets).toHaveLength(1)
    store.undo()
    expect(store.data.basic.name).toBe('周慕云')
  })

  it('首次进入保留空白草稿，不再默认后端技术栈', async () => {
    const store = useResumeStore()
    await store.hydrate()
    expect(store.hydrated).toBe(true)
    expect(store.firstRun).toBe(true)
    expect(store.data.careerId).toBe('')
    expect(store.data.techs).toHaveLength(0)
    expect(store.data.skillLines).toHaveLength(0)
  })

  it('选择职业后技能与描述自动适配，且不残留其他岗位内容', async () => {
    const store = useResumeStore()
    await store.hydrate()
    store.setCareer('design')
    expect(store.data.techs.length).toBeGreaterThan(0)
    expect(store.data.skillTags.length).toBeGreaterThan(0)
    const text = store.data.skillLines.map((l) => l.text).join('\n')
    expect(text.length).toBeGreaterThan(0)
    expect(text).not.toContain('Spring Boot')
    expect(text).not.toContain('MySQL')
    expect(text).not.toContain('Redis')
  })

  it('切换职业可一键替换为推荐技能，手工编辑的描述保留', async () => {
    const store = useResumeStore()
    await store.hydrate()
    store.setCareer('backend')
    store.updateSkillLine(store.data.skillLines[0].id, '我自己写的一条技能描述')
    store.applyCareerRecommendation('design')
    expect(store.data.techs.every((t) => ['Figma', '设计系统', '交互设计', 'Sketch', 'Photoshop'].includes(t.name))).toBe(true)
    const text = store.data.skillLines.map((l) => l.text).join('\n')
    expect(text).toContain('我自己写的一条技能描述')
    expect(text).not.toContain('Spring Boot')
  })

  it('套用模板时按模板适配岗位自动带入对应技能', async () => {
    const store = useResumeStore()
    await store.hydrate()
    const design = DESIGNS.find((d) => d.careers.some((c) => c !== 'other' && CAREER_INDEX[c]))
    if (!design) return
    store.setDesign(design.id)
    expect(store.data.careerId).toBe(design.careers.find((c) => c !== 'other' && CAREER_INDEX[c]))
    expect(store.data.techs.length).toBeGreaterThan(0)
    expect(store.data.skillLines.length).toBeGreaterThan(0)
  })
})

describe('AI Agent 开发岗位', () => {
  it('推荐技术全部能在目录中解析，示例人格与岗位互相对齐', () => {
    const career = CAREER_INDEX['agent-dev']
    expect(career, 'agent-dev 岗位应存在').toBeTruthy()
    for (const name of career.recommendedTech) {
      expect(findTech(name), name).toBeTruthy()
    }
    const sample = createSampleResume('agent')
    expect(sample.careerId).toBe('agent-dev')
    for (const tech of sample.techs) expect(findTech(tech.name), tech.name).toBeTruthy()
    expect(personaForCareer('agent-dev')).toBe('agent')
    const ids = designsForCareer('agent-dev').map((x) => x.id)
    expect(ids).toContain('tech-ai')
  })
})

describe('联系标签令牌 contactLabelFields', () => {  it('清洗时与默认值合并，非法输入整体丢弃', () => {
    expect(sanitizeOverrides({ contactLabelFields: { phone: false, bogus: 'x' } }).contactLabelFields).toEqual({
      ...DEFAULT_CONTACT_LABEL_FIELDS,
      phone: false
    })
    expect(sanitizeOverrides({ contactLabelFields: ['phone'] })).toEqual({})
    expect(sanitizeOverrides({ contactLabelFields: 'no' })).toEqual({})
  })

  it('差量只在真有改动时记录，等值不同引用不算改动', () => {
    const base = presetTokens(DESIGN_INDEX[DEFAULT_DESIGN_ID])
    const current = { ...base, contactLabelFields: { ...base.contactLabelFields, email: false } }
    expect(Object.keys(diffTokens(current, base))).toEqual(['contactLabelFields'])
    expect(Object.keys(diffTokens({ ...base, contactLabelFields: { ...base.contactLabelFields } }, base))).toEqual([])
  })

  it('保存的个性化标签设置在切换模板与重载后仍然生效', async () => {
    const store = useResumeStore()
    await store.hydrate()
    store.loadSample()
    store.setDesignToken({ showContactLabels: true, contactLabelFields: { ...DEFAULT_CONTACT_LABEL_FIELDS, github: false } })
    expect(store.design.contactLabelFields.github).toBe(false)
    const repo = await import('@/services/repository')
    const restored = repo.normalizeResume(JSON.parse(JSON.stringify(store.data)))
    expect(restored.meta.overrides.contactLabelFields?.github).toBe(false)
    const doc = buildDocument(restored)
    expect(doc.contacts.find((c) => c.label === 'GitHub')?.showLabel).toBe(false)
  })
})
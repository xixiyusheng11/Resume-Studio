import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import type {
  BasicInfo,
  CustomSection,
  CustomSectionItem,
  ResumeData,
  ResumeMeta,
  SavedPreset,
  SectionKey,
  SelectedTech,
  TechItem,
  Proficiency
} from '@/types/resume'
import type { DesignTokens, FieldKey } from '@/types/design'
import { FIELD_LABELS } from '@/types/design'
import { BUILTIN_SECTIONS } from '@/types/resume'
import { createEmptyResume, createSampleResume, type SamplePersona } from '@/data/sampleResume'
import { CAREER_INDEX } from '@/data/careers'
import { DESIGN_INDEX, DEFAULT_DESIGN_ID, getDesign } from '@/data/designs'
import { createRepository, normalizeResume } from '@/services/repository'
import { buildDocument, SECTION_TITLES, sectionTitle } from '@/lib/documentModel'
import { parseResumeMarkdown } from '@/lib/markdownParser'
import { generateSkillLines, mergeSkillLines, recommendedForCareer } from '@/lib/skillGenerator'
import { diffTokens, presetTokens, randomizeTokens, resolveDesign, sanitizeOverrides } from '@/utils/design'
import { normalizeHex } from '@/utils/color'
import { uid } from '@/utils/id'

const SAVE_DEBOUNCE = 600
const HISTORY_LIMIT = 25

export interface UndoEntry {
  label: string
  at: number
  snapshot: ResumeData
}

/** meta 平铺字段与令牌的对应关系（导出器与旧草稿读平铺字段） */
const TOKEN_TO_META: Partial<Record<keyof DesignTokens, keyof ResumeMeta>> = {
  themeColor: 'themeColor',
  fontSize: 'fontSize',
  lineHeight: 'lineHeight',
  margin: 'margin',
  photoShow: 'showPhoto'
}

export const useResumeStore = defineStore('resume', () => {
  const data = ref<ResumeData>(createEmptyResume())
  const hydrated = ref(false)
  const saving = ref(false)
  const lastSavedAt = ref<string | null>(null)
  const storageError = ref<string | null>(null)
  const firstRun = ref(false)
  const repo = createRepository()

  /** 文档模型：纸张引擎与三种导出共用同一份结构 */
  const doc = computed(() => buildDocument(data.value))
  /** 解析后的排版令牌 */
  const design = computed(() => resolveDesign(data.value.meta, DESIGN_INDEX))
  const currentDesign = computed(() => getDesign(data.value.meta.designId))
  /** 当前样式相对模板默认值的改动数量 */
  const personalizationCount = computed(() => Object.keys(data.value.meta.overrides ?? {}).length)

  async function hydrate() {
    if (hydrated.value) return
    const loaded = await repo.load()
    if (loaded) {
      data.value = loaded
    } else {
      // 首次进入保留干净草稿：不预置任何岗位的 tech 栈，选职业方向或模板后技能与描述会自动适配
      data.value = createEmptyResume()
      firstRun.value = true
    }
    hydrated.value = true
    if (firstRun.value) await flushSave()
  }

  let timer: number | undefined
  watch(
    data,
    () => {
      if (!hydrated.value) return
      window.clearTimeout(timer)
      timer = window.setTimeout(flushSave, SAVE_DEBOUNCE)
    },
    { deep: true }
  )

  async function flushSave() {
    saving.value = true
    try {
      await repo.save(data.value)
      lastSavedAt.value = new Date().toISOString()
      storageError.value = null
    } catch (err: any) {
      storageError.value =
        err && String(err.message).includes('quota')
          ? '本机存储空间不足，请缩小证件照或改用云端保存'
          : `自动保存失败：${err?.message || err}`
    } finally {
      saving.value = false
    }
  }

  // 关标签页 / 切后台时立刻落盘，避免防抖窗口内的最后一次编辑丢失
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    const flushOnHide = () => {
      if (hydrated.value) void flushSave()
    }
    window.addEventListener('pagehide', flushOnHide)
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') flushOnHide()
      })
    }
  }

  /* ---------------- 撤销 ---------------- */

  const history = ref<UndoEntry[]>([])
  const lastUndoable = computed(() => history.value[history.value.length - 1] ?? null)

  function snapshot(label: string, coalesceMs = 0) {
    const last = history.value[history.value.length - 1]
    // 连续拖动滑杆视为一次操作：保留手势开始前的快照，避免撤销条被中间态刷屏
    if (coalesceMs > 0 && last && last.label === label && Date.now() - last.at < coalesceMs) return
    history.value.push({
      label,
      at: Date.now(),
      snapshot: JSON.parse(JSON.stringify(data.value)) as ResumeData
    })
    if (history.value.length > HISTORY_LIMIT) history.value.shift()
  }

  function undo(): string | null {
    const entry = history.value.pop()
    if (!entry) return null
    data.value = entry.snapshot
    return entry.label
  }

  function dismissUndo() {
    history.value = []
  }

  /* ---------------- 基本信息 ---------------- */

  function updateBasic(patch: Partial<BasicInfo>) {
    data.value.basic = { ...data.value.basic, ...patch }
  }

  function toggleField(key: FieldKey, value?: boolean) {
    const next = value ?? !data.value.meta.fields[key]
    if (next === data.value.meta.fields[key]) return
    snapshot(`${next ? '显示' : '隐藏'}字段「${FIELD_LABELS[key]}」`)
    data.value.meta.fields = { ...data.value.meta.fields, [key]: next }
  }

  /* ---------------- 职业 ---------------- */

  const career = computed(() => data.value.careerId)

  /** 选择职业：只补齐空缺，不覆盖用户已经填写的内容 */
  function setCareer(id: string) {
    if (data.value.careerId === id) return
    snapshot(id ? `选择职业「${CAREER_INDEX[id]?.label ?? id}」` : '清除职业选择')
    data.value.careerId = id
    const rec = recommendedForCareer(id)
    if (!data.value.basic.jobIntention) {
      const alias = CAREER_INDEX[id]?.aliases[0] || ''
      if (alias) data.value.basic.jobIntention = alias
    }
    if (data.value.techs.length === 0) addTechs(rec.techs)
    if (data.value.skillTags.length === 0) {
      data.value.skillTags = rec.tags.map((label) => ({ id: uid('tag'), label }))
    }
    // 技能描述随职业自适应：还没有任何描述时，按当前职业的技能组合生成
    if (data.value.skillLines.length === 0 && data.value.techs.length > 0) regenerateSkills()
  }

  /** 换职业时替换为推荐技能：同名技能保留熟练度，手工编辑过的描述保留 */
  function applyCareerRecommendation(id: string) {
    const rec = recommendedForCareer(id)
    if (!rec.techs.length) return
    snapshot(`应用「${CAREER_INDEX[id]?.label ?? id}」推荐技能`)
    const prevLevel = new Map(data.value.techs.map((t) => [t.name, t.proficiency]))
    data.value.techs = rec.techs.map((t) => ({ ...t, proficiency: prevLevel.get(t.name) ?? t.proficiency }))
    if (!data.value.skillTags.length) data.value.skillTags = rec.tags.map((label) => ({ id: uid('tag'), label }))
    regenerateSkills()
  }

  /* ---------------- 技术栈 ---------------- */

  const selectedTechNames = computed(() => new Set(data.value.techs.map((t) => t.name)))

  function isTechSelected(name: string) {
    return selectedTechNames.value.has(name)
  }

  function addTechs(items: SelectedTech[]) {
    const exist = new Set(data.value.techs.map((t) => t.name))
    for (const item of items) {
      if (!exist.has(item.name)) data.value.techs.push({ ...item })
    }
  }

  function addTech(item: TechItem, proficiency: Proficiency = '熟悉') {
    if (isTechSelected(item.name)) return
    data.value.techs.push({ name: item.name, category: item.category, proficiency })
  }

  function removeTech(name: string) {
    snapshot(`移除技能「${name}」`)
    data.value.techs = data.value.techs.filter((t) => t.name !== name)
  }

  function toggleTech(item: TechItem) {
    if (isTechSelected(item.name)) removeTech(item.name)
    else addTech(item)
  }

  function setProficiency(name: string, proficiency: Proficiency) {
    const hit = data.value.techs.find((t) => t.name === name)
    if (hit) hit.proficiency = proficiency
  }

  /* ---------------- 技能描述 ---------------- */

  function regenerateSkills(options: { keepManual?: boolean } = {}) {
    const keepManual = options.keepManual !== false
    const generated = generateSkillLines(data.value.careerId, data.value.techs)
    const existing = keepManual ? data.value.skillLines : []
    data.value.skillLines = mergeSkillLines(
      existing.map((l) => (l.edited ? l : { ...l, edited: false })),
      generated
    )
  }

  function updateSkillLine(id: string, text: string) {
    const line = data.value.skillLines.find((l) => l.id === id)
    if (!line) return
    if (line.text !== text) {
      line.text = text
      line.edited = true
    }
  }

  function addSkillLine(text = '') {
    data.value.skillLines.push({ id: uid('man'), text, source: 'manual', edited: true })
  }

  function removeSkillLine(id: string) {
    const line = data.value.skillLines.find((l) => l.id === id)
    snapshot(`删除技能描述「${(line?.text || '').slice(0, 12)}…」`)
    data.value.skillLines = data.value.skillLines.filter((l) => l.id !== id)
  }

  function moveSkillLine(index: number, delta: number) {
    const arr = data.value.skillLines
    const target = index + delta
    if (target < 0 || target >= arr.length) return
    const [item] = arr.splice(index, 1)
    arr.splice(target, 0, item)
  }

  /* ---------------- 技能标签 ---------------- */

  function addSkillTag(label: string) {
    const value = label.trim()
    if (!value) return
    if (data.value.skillTags.some((t) => t.label === value)) return
    data.value.skillTags.push({ id: uid('tag'), label: value })
  }

  function removeSkillTag(id: string) {
    const tag = data.value.skillTags.find((t) => t.id === id)
    snapshot(`删除关键词「${tag?.label ?? ''}」`)
    data.value.skillTags = data.value.skillTags.filter((t) => t.id !== id)
  }

  /* ---------------- 列表型模块 ---------------- */

  type RowKey = 'educations' | 'experiences' | 'projects' | 'awards'

  function patchList(key: RowKey, id: string, patch: Record<string, unknown>) {
    const list = data.value[key] as unknown as { id: string }[]
    const hit = list.find((item) => item.id === id)
    if (hit) Object.assign(hit, patch)
  }

  function appendRow(key: RowKey) {
    switch (key) {
      case 'educations':
        data.value.educations.push({
          id: uid('edu'),
          school: '',
          major: '',
          degree: '本科',
          startDate: '',
          endDate: '',
          detail: ''
        })
        break
      case 'experiences':
        data.value.experiences.push({ id: uid('exp'), company: '', role: '', startDate: '', endDate: '', bullets: [] })
        break
      case 'projects':
        data.value.projects.push({
          id: uid('prj'),
          name: '',
          role: '',
          startDate: '',
          endDate: '',
          techStack: '',
          description: '',
          highlights: [],
          link: ''
        })
        break
      case 'awards':
        data.value.awards.push({ id: uid('awd'), name: '', date: '', issuer: '' })
        break
    }
  }

  function removeRow(key: RowKey, id: string) {
    const list = data.value[key] as unknown as { id: string }[]
    const hit = list.find((row) => row.id === id) as Record<string, unknown> | undefined
    const label = String(hit?.name || hit?.company || hit?.school || '条目')
    snapshot(`删除「${label}」`)
    data.value[key] = list.filter((row) => row.id !== id) as never
  }

  function moveRow(key: RowKey, index: number, delta: number) {
    const list = data.value[key] as unknown as { id: string }[]
    const target = index + delta
    if (target < 0 || target >= list.length) return
    const [item] = list.splice(index, 1)
    list.splice(target, 0, item)
  }

  /** 拖拽排序：把 id 移动到 targetId 的位置 */
  function reorderRow(key: RowKey, id: string, targetId: string) {
    const list = data.value[key] as unknown as { id: string }[]
    const from = list.findIndex((r) => r.id === id)
    const to = list.findIndex((r) => r.id === targetId)
    if (from < 0 || to < 0 || from === to) return
    const [item] = list.splice(from, 1)
    list.splice(to, 0, item)
  }

  function setSummary(text: string) {
    data.value.summary = text
  }

  /* ---------------- 自定义模块 ---------------- */

  function addCustomSection(title: string, kind: CustomSection['kind'] = 'entry', items: Partial<CustomSectionItem>[] = []) {
    const id = `custom:${uid('sec')}`
    const section: CustomSection = {
      id,
      title,
      kind,
      items: items.map((i) => ({
        id: uid('item'),
        title: i.title ?? '',
        subtitle: i.subtitle ?? '',
        period: i.period ?? '',
        detail: i.detail ?? '',
        bullets: i.bullets ?? []
      }))
    }
    data.value.customSections.push(section)
    data.value.meta.sectionOrder.push(id)
    return id
  }

  function updateCustomSection(id: string, patch: Partial<Omit<CustomSection, 'items'>>) {
    const hit = data.value.customSections.find((s) => s.id === id)
    if (hit) Object.assign(hit, patch)
  }

  function removeCustomSection(id: string) {
    const hit = data.value.customSections.find((s) => s.id === id)
    snapshot(`删除模块「${hit?.title ?? ''}」`)
    data.value.customSections = data.value.customSections.filter((s) => s.id !== id)
    data.value.meta.sectionOrder = data.value.meta.sectionOrder.filter((k) => k !== id)
    data.value.meta.hidden = data.value.meta.hidden.filter((k) => k !== id)
    delete data.value.meta.titles[id]
  }

  function addCustomItem(sectionId: string) {
    const hit = data.value.customSections.find((s) => s.id === sectionId)
    if (!hit) return
    hit.items.push({ id: uid('item'), title: '', subtitle: '', period: '', detail: '', bullets: [] })
  }

  function patchCustomItem(sectionId: string, itemId: string, patch: Partial<CustomSectionItem>) {
    const hit = data.value.customSections.find((s) => s.id === sectionId)
    const item = hit?.items.find((i) => i.id === itemId)
    if (item) Object.assign(item, patch)
  }

  function removeCustomItem(sectionId: string, itemId: string) {
    const hit = data.value.customSections.find((s) => s.id === sectionId)
    if (!hit) return
    snapshot('删除模块条目')
    hit.items = hit.items.filter((i) => i.id !== itemId)
  }

  function moveCustomItem(sectionId: string, index: number, delta: number) {
    const hit = data.value.customSections.find((s) => s.id === sectionId)
    if (!hit) return
    const target = index + delta
    if (target < 0 || target >= hit.items.length) return
    const [item] = hit.items.splice(index, 1)
    hit.items.splice(target, 0, item)
  }

  /* ---------------- 模块管理 ---------------- */

  function renameSection(key: string, title: string) {
    const value = title.trim()
    const before = sectionTitle(data.value, key)
    const custom = data.value.customSections.find((s) => s.id === key)
    if (custom) {
      if (value) custom.title = value
      delete data.value.meta.titles[key]
    } else {
      const fallback = SECTION_TITLES[key as SectionKey]
      if (!value || value === fallback) {
        delete data.value.meta.titles[key]
      } else {
        data.value.meta.titles[key] = value
      }
    }
    if (sectionTitle(data.value, key) !== before) snapshot(`重命名模块「${before}」`)
  }

  function toggleSectionHidden(key: string, value?: boolean) {
    const hidden = new Set(data.value.meta.hidden)
    const next = value ?? !hidden.has(key)
    if (next === hidden.has(key)) return
    snapshot(`${next ? '隐藏' : '显示'}模块「${sectionTitle(data.value, key)}」`)
    if (next) hidden.add(key)
    else hidden.delete(key)
    data.value.meta.hidden = [...hidden]
  }

  function moveSection(index: number, delta: number) {
    const order = data.value.meta.sectionOrder
    const target = index + delta
    if (target < 0 || target >= order.length) return
    const [key] = order.splice(index, 1)
    order.splice(target, 0, key)
  }

  function reorderSection(id: string, targetId: string) {
    const order = data.value.meta.sectionOrder
    const from = order.indexOf(id)
    const to = order.indexOf(targetId)
    if (from < 0 || to < 0 || from === to) return
    const [key] = order.splice(from, 1)
    order.splice(to, 0, key)
  }

  /** 采用当前模板推荐的模块顺序 */
  function applySuggestedOrder() {
    const preset = getDesign(data.value.meta.designId)
    const suggested = preset?.suggestedOrder
    if (!suggested?.length) return false
    snapshot('调整模块顺序')
    const custom = data.value.meta.sectionOrder.filter((k) => k.startsWith('custom:'))
    const known = [...BUILTIN_SECTIONS, ...custom] as string[]
    const picked = suggested.filter((k) => known.includes(k))
    data.value.meta.sectionOrder = [...picked, ...known.filter((k) => !picked.includes(k))]
    return true
  }

  /* ---------------- 模板与个性化 ---------------- */

  function setMeta(patch: Partial<ResumeMeta>) {
    const tokenPatch: Record<string, unknown> = {}
    const rest: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(patch)) {
      if (key === 'themeColor' || key === 'fontSize' || key === 'lineHeight' || key === 'margin' || key === 'showPhoto') {
        tokenPatch[key === 'showPhoto' ? 'photoShow' : key] = value
      } else {
        rest[key] = value
      }
    }
    if (Object.keys(rest).length) Object.assign(data.value.meta, rest)
    if (Object.keys(tokenPatch).length) setDesignToken(tokenPatch as Partial<DesignTokens>)
  }

  /** 个性化：所有改动实时生效，并记录为相对模板的 overrides */
  function setDesignToken(patch: Partial<DesignTokens>) {
    const clean = sanitizeOverrides(patch)
    if (!Object.keys(clean).length) return
    snapshot('调整排版', 1500)
    const overrides = { ...data.value.meta.overrides }
    for (const [key, value] of Object.entries(clean)) {
      ;(overrides as Record<string, unknown>)[key] = value
      const metaKey = TOKEN_TO_META[key as keyof DesignTokens]
      if (metaKey) {
        ;(data.value.meta as Record<string, unknown>)[metaKey] =
          key === 'themeColor' ? normalizeHex(String(value)) : value
      }
    }
    data.value.meta.overrides = overrides
  }

  /** 切换模板：只改排版，内容字段完全不动 */
  function setDesign(id: string) {
    const preset = DESIGN_INDEX[id]
    if (!preset) return
    const previous = data.value.meta.designId
    if (previous === id) return
    snapshot(`切换模板「${getDesign(previous)?.label ?? previous}」`)
    const keep = data.value.meta.keepPersonalization
    const overrides = keep ? { ...data.value.meta.overrides } : {}
    const resolved = { ...presetTokens(preset), ...overrides }
    data.value.meta = {
      ...data.value.meta,
      designId: id,
      templateId: id,
      overrides,
      themeColor: resolved.themeColor,
      fontSize: resolved.fontSize,
      lineHeight: resolved.lineHeight,
      margin: resolved.margin,
      showPhoto: resolved.photoShow
    }
    // 还没选职业时，按模板适配岗位自动配合适的技能与描述（而不是默认后端技术栈）
    if (!data.value.careerId) {
      const fit = preset.careers.find((c) => c !== 'other' && CAREER_INDEX[c])
      if (fit) setCareer(fit)
    }
  }

  /** 兼容旧调用 */
  function setTemplate(id: string) {
    setDesign(id)
  }

  function setKeepPersonalization(value: boolean) {
    data.value.meta.keepPersonalization = value
  }

  /** 恢复当前模板默认排版（内容不动） */
  function resetDesign() {
    const preset = getDesign(data.value.meta.designId) ?? DESIGN_INDEX[DEFAULT_DESIGN_ID]
    const base = presetTokens(preset)
    snapshot('恢复模板默认排版')
    data.value.meta = {
      ...data.value.meta,
      overrides: {},
      themeColor: base.themeColor,
      fontSize: base.fontSize,
      lineHeight: base.lineHeight,
      margin: base.margin,
      showPhoto: base.photoShow
    }
  }

  /** 随机灵感：保留版式与内容，换一套配色 / 字体 / 符号语言 */
  function randomizeDesign() {
    setDesignToken(randomizeTokens(design.value))
  }

  /* ---------------- 我的样式 ---------------- */

  function savePreset(name: string): SavedPreset {
    const preset: SavedPreset = {
      id: uid('style'),
      name: name.trim() || `我的样式 ${data.value.meta.presets.length + 1}`,
      createdAt: new Date().toISOString(),
      baseId: data.value.meta.designId,
      tokens: diffTokens(design.value, presetTokens(getDesign(data.value.meta.designId)))
    }
    data.value.meta.presets.push(preset)
    return preset
  }

  function applyPreset(id: string) {
    const hit = data.value.meta.presets.find((p) => p.id === id)
    if (!hit) return
    snapshot(`应用样式「${hit.name}」`)
    const base = presetTokens(DESIGN_INDEX[hit.baseId] ?? DESIGN_INDEX[DEFAULT_DESIGN_ID])
    const resolved = { ...base, ...hit.tokens }
    data.value.meta = {
      ...data.value.meta,
      designId: hit.baseId,
      templateId: hit.baseId,
      overrides: { ...hit.tokens },
      themeColor: resolved.themeColor,
      fontSize: resolved.fontSize,
      lineHeight: resolved.lineHeight,
      margin: resolved.margin,
      showPhoto: resolved.photoShow
    }
  }

  function renamePreset(id: string, name: string) {
    const hit = data.value.meta.presets.find((p) => p.id === id)
    const next = name.trim()
    if (!hit || !next || hit.name === next) return
    snapshot(`重命名样式「${hit.name}」`)
    hit.name = next
  }

  function deletePreset(id: string) {
    const hit = data.value.meta.presets.find((p) => p.id === id)
    snapshot(`删除样式「${hit?.name ?? ''}」`)
    data.value.meta.presets = data.value.meta.presets.filter((p) => p.id !== id)
  }

  /* ---------------- 导入 / 导出 / 重置 ---------------- */

  function exportJson(): string {
    return JSON.stringify(data.value, null, 2)
  }

  function importJson(raw: string) {
    const parsed = normalizeResume(JSON.parse(raw))
    snapshot('导入 JSON 覆盖草稿')
    // 我的样式跟着账号走，不因导入别人分享的简历而丢失
    parsed.meta.presets = [...data.value.meta.presets, ...parsed.meta.presets.filter((p) => !data.value.meta.presets.some((m) => m.id === p.id))]
    data.value = parsed
    return parsed
  }

  /** MD 源码 -> 内容回写：排版设置保留，MD 里删掉的模块转隐藏（可恢复），删掉的联系方式栏目同步移除 */
  function applyMarkdown(mdText: string) {
    const plan = parseResumeMarkdown(mdText, data.value)
    if (!plan.sectionOrder.length) throw new Error('未找到任何「## 模块」标题，无法应用')
    snapshot('MD 源码修改')
    const d = data.value
    const present = new Set(plan.sectionOrder)
    const renderedKeys = buildDocument(d).sections.map((s) => s.key)
    const hidden = new Set(d.meta.hidden ?? [])
    for (const key of renderedKeys) if (!present.has(key)) hidden.add(key)
    for (const key of present) hidden.delete(key)
    const order = [...plan.sectionOrder, ...d.meta.sectionOrder.filter((k) => !present.has(k))]
    const titles = { ...d.meta.titles }
    for (const key of Object.keys(SECTION_TITLES)) {
      if (plan.titles[key]) titles[key] = plan.titles[key]
      else if (present.has(key)) delete titles[key]
    }
    const fields = { ...d.meta.fields, ...plan.fieldVisibility }
    data.value = {
      ...d,
      basic: { ...d.basic, ...plan.basic },
      summary: plan.summary,
      techs: plan.techs,
      skillTags: plan.skillTags,
      skillLines: plan.skillLines,
      educations: plan.educations,
      experiences: plan.experiences,
      projects: plan.projects,
      awards: plan.awards,
      customSections: [...plan.customSections, ...d.customSections.filter((s) => !present.has(s.id))],
      meta: { ...d.meta, sectionOrder: order, hidden: [...hidden], titles, fields }
    }
    return plan
  }

  function clearAll() {
    snapshot('清空草稿')
    const fresh = createEmptyResume()
    fresh.meta.presets = data.value.meta.presets
    data.value = fresh
  }

  function loadSample(persona: SamplePersona = 'backend') {
    snapshot('填充示例数据')
    const presets = data.value.meta.presets
    const sample = createSampleResume(persona)
    sample.meta.presets = presets
    data.value = sample
    regenerateSkills({ keepManual: false })
  }

  const completeness = computed(() => {
    const checks: { label: string; done: boolean }[] = [
      { label: '基本信息', done: !!(data.value.basic.name && data.value.basic.phone && data.value.basic.email) },
      { label: '求职意向', done: !!data.value.basic.jobIntention },
      { label: '能力关键词', done: data.value.techs.length >= 3 || data.value.skillTags.length >= 3 },
      { label: '技能描述', done: data.value.skillLines.length > 0 },
      { label: '教育背景', done: data.value.educations.length > 0 },
      { label: '经历或项目', done: data.value.experiences.length > 0 || data.value.projects.length > 0 },
      { label: '自我评价', done: data.value.summary.trim().length >= 20 }
    ]
    const done = checks.filter((c) => c.done).length
    return { checks, done, total: checks.length, percent: Math.round((done / checks.length) * 100) }
  })

  return {
    // state
    data,
    hydrated,
    saving,
    lastSavedAt,
    storageError,
    firstRun,
    career,
    history,
    // getters
    doc,
    design,
    currentDesign,
    personalizationCount,
    completeness,
    selectedTechNames,
    lastUndoable,
    // actions
    hydrate,
    flushSave,
    snapshot,
    undo,
    dismissUndo,
    updateBasic,
    toggleField,
    setCareer,
    applyCareerRecommendation,
    isTechSelected,
    addTech,
    addTechs,
    removeTech,
    toggleTech,
    setProficiency,
    regenerateSkills,
    updateSkillLine,
    addSkillLine,
    removeSkillLine,
    moveSkillLine,
    addSkillTag,
    removeSkillTag,
    patchList,
    appendRow,
    removeRow,
    moveRow,
    reorderRow,
    setSummary,
    addCustomSection,
    updateCustomSection,
    removeCustomSection,
    addCustomItem,
    patchCustomItem,
    removeCustomItem,
    moveCustomItem,
    renameSection,
    toggleSectionHidden,
    moveSection,
    reorderSection,
    applySuggestedOrder,
    setMeta,
    setDesignToken,
    setDesign,
    setTemplate,
    setKeepPersonalization,
    resetDesign,
    randomizeDesign,
    savePreset,
    applyPreset,
    renamePreset,
    deletePreset,
    exportJson,
    importJson,
    applyMarkdown,
    clearAll,
    loadSample
  }
})
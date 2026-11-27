<script setup lang="ts">
import { computed, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { ArrowDown, ArrowUp, Delete, EditPen, View } from '@element-plus/icons-vue'
import DesignThumb from './DesignThumb.vue'
import RailSlider from './controls/RailSlider.vue'
import RailSelect from './controls/RailSelect.vue'
import RailSwitch from './controls/RailSwitch.vue'
import PaperSheet from '../paper/PaperSheet.vue'
import { useResumeStore } from '@/stores/resume'
import { DESIGNS, DESIGN_GROUPS, DESIGN_INDEX, THEME_COLORS, designsForCareer } from '@/data/designs'
import { CAREER_INDEX } from '@/data/careers'
import { buildDocument, SECTION_TITLES } from '@/lib/documentModel'
import { exportJson, readFileText } from '@/lib/exporters'
import { requestExport } from '@/lib/exportGate'
import { CONTACT_FIELD_KEYS, FIELD_LABELS, type ContactFieldKey, type DesignGroup, type DesignTokens, type FieldKey } from '@/types/design'
import {
  BULLET_OPTIONS,
  CONTACT_OPTIONS,
  DATE_OPTIONS,
  DIVIDER_OPTIONS,
  FONT_OPTIONS,
  HEADER_OPTIONS,
  LAYOUT_OPTIONS,
  PALETTES,
  PHOTO_POSITION_OPTIONS,
  SKILL_OPTIONS,
  TAG_OPTIONS,
  TITLE_OPTIONS,
  paletteToTokens,
  presetTokens
} from '@/utils/design'

const store = useResumeStore()
const d = computed(() => store.design)

defineEmits<{ collapse: [] }>()

function set<K extends keyof DesignTokens>(key: K, value: DesignTokens[K]) {
  store.setDesignToken({ [key]: value } as Partial<DesignTokens>)
}

function setContactLabel(key: ContactFieldKey, on: boolean) {
  set('contactLabelFields', { ...d.value.contactLabelFields, [key]: on })
}

/* ---------------- 模板库 ---------------- */

const query = ref('')
const group = ref<'全部' | DesignGroup>('全部')
const onlyCareer = ref(false)
const sortBy = ref<'match' | 'name' | 'single'>('match')

const SORT_OPTIONS = [
  { value: 'match', label: '按岗位匹配' },
  { value: 'single', label: '单栏优先' },
  { value: 'name', label: '按名称' }
]

const filteredDesigns = computed(() => {
  let list = onlyCareer.value ? designsForCareer(store.data.careerId) : [...DESIGNS]
  if (group.value !== '全部') list = list.filter((x) => x.group === group.value)
  const q = query.value.trim().toLowerCase()
  if (q) {
    list = list.filter((x) =>
      [x.label, x.desc, x.bestFor, x.group, ...x.careers.map((c) => CAREER_INDEX[c]?.label ?? '')]
        .join(' ')
        .toLowerCase()
        .includes(q)
    )
  }
  if (sortBy.value === 'name') list = [...list].sort((a, b) => a.label.localeCompare(b.label, 'zh-CN'))
  else if (sortBy.value === 'single')
    list = [...list].sort((a, b) => Number(b.singleColumn) - Number(a.singleColumn))
  else if (store.data.careerId)
    list = [...list].sort(
      (a, b) => Number(b.careers.includes(store.data.careerId)) - Number(a.careers.includes(store.data.careerId))
    )
  return list
})

const currentPreset = computed(() => DESIGN_INDEX[store.data.meta.designId])
const careerLabel = computed(() => CAREER_INDEX[store.data.careerId]?.label ?? '未选择职业')

function applyDesign(id: string) {
  if (id === store.data.meta.designId) return
  store.setDesign(id)
  ElMessage.success(`已套用「${DESIGN_INDEX[id]?.label}」，填写内容原样保留`)
}

/* ---------------- 模板详情抽屉 ---------------- */

const detailId = ref<string | null>(null)
const detailPreset = computed(() => (detailId.value ? DESIGN_INDEX[detailId.value] : undefined))
const drawerOpen = computed({
  get: () => !!detailId.value,
  set: (v: boolean) => {
    if (!v) detailId.value = null
  }
})

/** 抽屉里的实时样张：用当前内容 + 该模板默认令牌渲染，不改动草稿 */
const detailDoc = computed(() => {
  if (!detailId.value) return null
  return buildDocument({
    ...store.data,
    meta: { ...store.data.meta, designId: detailId.value, templateId: detailId.value, overrides: {} }
  })
})

const detailTokens = computed(() => (detailPreset.value ? presetTokens(detailPreset.value) : null))

function openDetail(id: string) {
  detailId.value = id
}

/* ---------------- 配色 ---------------- */

const activePalette = computed(() =>
  PALETTES.find((p) => p.theme === d.value.themeColor && p.accent === d.value.accentColor)
)

function applyPalette(id: string) {
  const p = PALETTES.find((x) => x.id === id)
  if (!p) return
  store.setDesignToken(paletteToTokens(p))
}

const COLOR_CELLS: { key: keyof DesignTokens; label: string }[] = [
  { key: 'themeColor', label: '主题色' },
  { key: 'accentColor', label: '强调色' },
  { key: 'inkColor', label: '正文色' },
  { key: 'mutedColor', label: '次要文字' },
  { key: 'paperColor', label: '纸张底色' },
  { key: 'sidebarColor', label: '侧栏底色' }
]

const COLOR_PREDEFINE = ['#1d4ed8', '#0f766e', '#b91c1c', '#6d28d9', '#b45309', '#15803d', '#be185d', '#0e7490', '#111827', '#f59e0b', '#ffffff', '#fffdf7']

/* ---------------- 字体 ---------------- */

const WEIGHT_OPTIONS = [
  { value: '400', label: '常规 400' },
  { value: '500', label: '中等 500' },
  { value: '600', label: '半粗 600' },
  { value: '700', label: '加粗 700' },
  { value: '800', label: '特粗 800' }
]

const NAME_COLOR_OPTIONS = [
  { value: 'ink', label: '正文墨色' },
  { value: 'theme', label: '主题色' },
  { value: 'accent', label: '强调色' }
]

const PHOTO_SHAPE_OPTIONS = [
  { value: 'square', label: '方形' },
  { value: 'rounded', label: '圆角' },
  { value: 'circle', label: '圆形' }
]

const photoShapeProxy = computed({
  get: () => d.value.photoShape as string,
  set: (v: string) => set('photoShape', v as DesignTokens['photoShape'])
})

const isSideLayout = computed(() => d.value.layout === 'sidebar-left' || d.value.layout === 'sidebar-right')
const layoutHint = computed(() => LAYOUT_OPTIONS.find((o) => o.value === d.value.layout)?.hint ?? '')

/* ---------------- 信息显隐 ---------------- */

const FIELD_KEYS = Object.keys(FIELD_LABELS) as FieldKey[]

/* ---------------- 模块顺序 ---------------- */

const dragKey = ref<string | null>(null)
const overKey = ref<string | null>(null)
const editingKey = ref<string | null>(null)
const editingText = ref('')

function sectionLabel(key: string): string {
  const renamed = store.data.meta.titles?.[key]
  if (renamed) return renamed
  if (key in SECTION_TITLES) return SECTION_TITLES[key as keyof typeof SECTION_TITLES]
  return store.data.customSections.find((s) => s.id === key)?.title || '自定义模块'
}

function isHidden(key: string): boolean {
  return store.data.meta.hidden.includes(key)
}

function startEdit(key: string) {
  editingKey.value = key
  editingText.value = sectionLabel(key)
}

function commitEdit() {
  if (editingKey.value) store.renameSection(editingKey.value, editingText.value)
  editingKey.value = null
}

function onDrop(target: string) {
  if (dragKey.value && dragKey.value !== target) store.reorderSection(dragKey.value, target)
  dragKey.value = null
  overKey.value = null
}

const newSectionTitle = ref('')
const newSectionKind = ref<'entry' | 'list'>('entry')
const SECTION_KIND_OPTIONS = [
  { value: 'entry', label: '条目式（标题 + 时间 + 描述）' },
  { value: 'list', label: '清单式（逐条要点）' }
]
const QUICK_SECTIONS = ['证书与资质', '论文发表', '专利成果', '作品集', '语言能力', '志愿服务', '培训经历']

function addSection(title?: string) {
  const value = (title ?? newSectionTitle.value).trim()
  if (!value) {
    ElMessage.warning('先给模块起个名字，例如「证书与资质」')
    return
  }
  store.addCustomSection(value, newSectionKind.value)
  newSectionTitle.value = ''
  ElMessage.success(`已添加「${value}」，在左侧「模块管理」里填写内容`)
}

function useSuggestedOrder() {
  const ok = store.applySuggestedOrder()
  ElMessage[ok ? 'success' : 'info'](ok ? '已采用该模板推荐的模块顺序' : '这套模板没有特定顺序建议')
}

/* ---------------- 我的样式 ---------------- */

const presetName = ref('')
const styleInput = ref<HTMLInputElement | null>(null)
const renamingId = ref<string | null>(null)
const renameValue = ref('')
let renameEl: HTMLInputElement | null = null

function saveCurrentStyle() {
  const preset = store.savePreset(presetName.value)
  presetName.value = ''
  ElMessage.success(`已保存「${preset.name}」，换设备导入 JSON 后依然可用`)
}

function renameStyle(id: string, current: string) {
  renamingId.value = id
  renameValue.value = current
}

/** 行内重命名：不用浏览器原生弹窗，焦点与全选在挂载时就位 */
function setRenameInput(el: unknown) {
  renameEl = el instanceof HTMLInputElement ? el : null
  if (renameEl) {
    renameEl.focus()
    renameEl.select()
  }
}

function commitRename() {
  const id = renamingId.value
  if (!id) return
  const name = renameValue.value.trim()
  renamingId.value = null
  renameEl = null
  if (!name) {
    ElMessage.warning('样式名称不能为空，已保留原名')
    return
  }
  store.renamePreset(id, name)
  ElMessage.success('已重命名')
}

function cancelRename() {
  renamingId.value = null
  renameEl = null
}

function exportStyle() {
  requestExport({
    kind: '样式',
    title: '导出样式文件',
    filename: `${store.data.basic.name || '我的'}-简历样式-简历数据.json`,
    notes: ['只包含模板与个性化排版设置，不含简历内容', '可在其他草稿里导入复用这套样式'],
    run: () => {
      const payload = {
        kind: 'resume-studio-style',
        version: 1,
        name: currentPreset.value?.label ?? '我的样式',
        designId: store.data.meta.designId,
        overrides: store.data.meta.overrides,
        savedAt: new Date().toISOString()
      }
      exportJson(JSON.stringify(payload, null, 2), `${store.data.basic.name || '我的'}-简历样式`)
      ElMessage.success('样式文件已导出，可随时导入复用')
    }
  })
}

async function onPickStyle(file: File) {
  try {
    const parsed = JSON.parse(await readFileText(file))
    if (parsed?.kind !== 'resume-studio-style') throw new Error('这不是 Resume Studio 的样式文件')
    if (parsed.designId && DESIGN_INDEX[parsed.designId]) store.setDesign(parsed.designId)
    store.setDesignToken(parsed.overrides ?? {})
    const preset = store.savePreset(parsed.name || '导入的样式')
    ElMessage.success(`已导入样式「${preset.name}」`)
  } catch (err: any) {
    ElMessage.error(`导入失败：${err?.message || err}`)
  }
}

/* ---------------- 快捷动作 ---------------- */

function randomize() {
  store.randomizeDesign()
  ElMessage.success('换了一套配色与符号语言，内容没动')
}

function resetAll() {
  store.resetDesign()
  ElMessage.success('已恢复这套模板的默认排版')
}
</script>

<template>
  <aside class="design-rail flex flex-col">
    <div class="rail-head">
      <div>
        <div class="rail-head-title">个性化控制区</div>
        <div class="rail-head-sub">每一处改动都即时生效，可随时撤销</div>
      </div>
      <span class="rail-count">{{ store.personalizationCount }} 项改动</span>
      <button type="button" class="rail-collapse" title="收起控制区，把空间让给预览" @click="$emit('collapse')">
        <el-icon><DArrowRight /></el-icon>
      </button>
    </div>

    <div class="rail-scroll work-scroll min-h-0 flex-1">
      <!-- 01 模板库 -->
      <section class="rail-group">
        <div class="rail-group-head">
          <span class="rail-group-index">01</span>
          <span class="rail-group-title">模板库 · {{ DESIGNS.length }} 套</span>
          <span class="rail-group-note">{{ careerLabel }}</span>
        </div>

        <el-input v-model="query" size="small" placeholder="搜索模板、岗位或风格" clearable class="mb-2">
          <template #prefix><el-icon><Search /></el-icon></template>
        </el-input>

        <div class="chip-row mb-2">
          <button type="button" class="chip" :class="{ 'is-active': group === '全部' }" @click="group = '全部'">全部</button>
          <button
            v-for="g in DESIGN_GROUPS"
            :key="g"
            type="button"
            class="chip"
            :class="{ 'is-active': group === g }"
            @click="group = g"
          >
            {{ g }}
          </button>
        </div>

        <div class="mb-2 flex items-center gap-2">
          <el-select v-model="sortBy" :options="SORT_OPTIONS" size="small" class="!flex-1" />
          <el-tooltip content="只看适配当前职业的模板" placement="top">
            <el-switch v-model="onlyCareer" size="small" inline-prompt active-text="适配" inactive-text="全部" />
          </el-tooltip>
        </div>

        <div class="thumb-grid">
          <div
            v-for="preset in filteredDesigns"
            :key="preset.id"
            class="thumb-card"
            :class="{ 'is-active': preset.id === store.data.meta.designId }"
            role="button"
            tabindex="0"
            :title="`${preset.label} · ${preset.bestFor}`"
            @click="applyDesign(preset.id)"
            @keydown.enter="applyDesign(preset.id)"
          >
            <button
              type="button"
              class="absolute left-1 top-1 z-10 grid h-4 w-4 place-items-center rounded-full bg-white/85 text-[9px] font-bold text-ink-700 shadow-sm hover:bg-lime"
              title="查看大图与说明"
              @click.stop="openDetail(preset.id)"
            >
              i
            </button>
            <DesignThumb :preset="preset" />
            <div class="thumb-name">{{ preset.label }}</div>
          </div>
        </div>

        <p v-if="!filteredDesigns.length" class="hint mt-2">没有匹配的模板，换个关键词或清空筛选试试。</p>

        <div v-if="currentPreset" class="mt-2 rounded-lg border border-paper-2 bg-paper-1 p-2">
          <div class="flex items-center gap-2">
            <span class="text-[12px] font-bold text-ink-900">{{ currentPreset.label }}</span>
            <el-tag size="small" :type="currentPreset.singleColumn ? 'success' : 'warning'" effect="plain">
              {{ currentPreset.singleColumn ? '单栏 · 机读友好' : '多栏 · 视觉优先' }}
            </el-tag>
          </div>
          <p class="hint mt-1">{{ currentPreset.desc }}。适合：{{ currentPreset.bestFor }}。</p>
        </div>
      </section>

      <!-- 02 配色 -->
      <section class="rail-group">
        <div class="rail-group-head">
          <span class="rail-group-index">02</span>
          <span class="rail-group-title">配色</span>
          <span class="rail-group-note">{{ activePalette?.label ?? '自定义' }}</span>
        </div>

        <div class="swatch-row mb-2">
          <button
            v-for="p in PALETTES"
            :key="p.id"
            type="button"
            class="swatch"
            :class="{ 'is-active': activePalette?.id === p.id }"
            :style="{ background: `linear-gradient(135deg, ${p.theme} 0 58%, ${p.accent} 58% 100%)` }"
            :title="`${p.label}：主色 ${p.theme} / 强调 ${p.accent}`"
            @click="applyPalette(p.id)"
          />
        </div>

        <div class="ctl-label"><span>主题色速选</span></div>
        <div class="swatch-row mb-2">
          <button
            v-for="c in THEME_COLORS"
            :key="c.value"
            type="button"
            class="swatch"
            :class="{ 'is-active': d.themeColor === c.value }"
            :style="{ background: c.value }"
            :title="c.label"
            @click="set('themeColor', c.value)"
          />
        </div>

        <div class="color-row">
          <label v-for="cell in COLOR_CELLS" :key="cell.key" class="color-cell">
            <span>{{ cell.label }}</span>
            <el-color-picker
              :model-value="String(d[cell.key])"
              size="small"
              :predefine="COLOR_PREDEFINE"
              @update:model-value="(v: string | null) => v && set(cell.key as 'themeColor', v)"
            />
          </label>
        </div>
      </section>

      <!-- 03 字体与文字 -->
      <section class="rail-group">
        <div class="rail-group-head">
          <span class="rail-group-index">03</span>
          <span class="rail-group-title">字体与文字</span>
          <span class="rail-group-note">离线可用</span>
        </div>

        <div class="ctl-grid">
          <RailSelect label="正文字体" :model-value="d.fontBody" :options="FONT_OPTIONS" @update:model-value="(v: string) => set('fontBody', v as DesignTokens['fontBody'])" />
          <RailSelect label="标题字体" :model-value="d.fontHeading" :options="FONT_OPTIONS" @update:model-value="(v: string) => set('fontHeading', v as DesignTokens['fontHeading'])" />
        </div>

        <RailSlider label="正文字号" :model-value="d.fontSize" :min="7" :max="18" :step="0.1" unit="pt" :precision="1" @update:model-value="(v: number) => set('fontSize', v)" />
        <RailSlider label="行高" :model-value="d.lineHeight" :min="1.1" :max="2.2" :step="0.05" :precision="2" @update:model-value="(v: number) => set('lineHeight', v)" />
        <RailSlider label="字间距" :model-value="d.letterSpacing" :min="0" :max="0.12" :step="0.005" unit="em" :precision="3" @update:model-value="(v: number) => set('letterSpacing', v)" />
        <RailSlider label="姓名放大倍数" :model-value="d.nameScale" :min="1.2" :max="3.4" :step="0.05" unit="×" :precision="2" @update:model-value="(v: number) => set('nameScale', v)" />

        <div class="ctl-grid">
          <RailSelect label="标题字重" :model-value="String(d.headingWeight)" :options="WEIGHT_OPTIONS" @update:model-value="(v: string) => set('headingWeight', Number(v))" />
          <RailSelect label="姓名颜色" :model-value="d.nameColorMode" :options="NAME_COLOR_OPTIONS" @update:model-value="(v: string) => set('nameColorMode', v as DesignTokens['nameColorMode'])" />
        </div>

        <RailSwitch label="姓名转大写（英文名适用）" :model-value="d.nameUppercase" @update:model-value="(v: boolean) => set('nameUppercase', v)" />
      </section>

      <!-- 04 版式与结构 -->
      <section class="rail-group">
        <div class="rail-group-head">
          <span class="rail-group-index">04</span>
          <span class="rail-group-title">版式与结构</span>
        </div>

        <RailSelect label="整体版式" :model-value="d.layout" :options="LAYOUT_OPTIONS" @update:model-value="(v: string) => set('layout', v as DesignTokens['layout'])" />
        <p class="hint mb-2 -mt-1">{{ layoutHint }}</p>

        <div class="ctl-grid">
          <RailSelect label="页眉样式" :model-value="d.headerStyle" :options="HEADER_OPTIONS" @update:model-value="(v: string) => set('headerStyle', v as DesignTokens['headerStyle'])" />
          <RailSelect label="章节标题" :model-value="d.titleStyle" :options="TITLE_OPTIONS" @update:model-value="(v: string) => set('titleStyle', v as DesignTokens['titleStyle'])" />
          <RailSelect label="标题分隔线" :model-value="d.divider" :options="DIVIDER_OPTIONS" @update:model-value="(v: string) => set('divider', v as DesignTokens['divider'])" />
          <RailSelect label="要点符号" :model-value="d.bulletGlyph" :options="BULLET_OPTIONS" @update:model-value="(v: string) => set('bulletGlyph', v as DesignTokens['bulletGlyph'])" />
          <RailSelect label="日期位置" :model-value="d.dateLayout" :options="DATE_OPTIONS" @update:model-value="(v: string) => set('dateLayout', v as DesignTokens['dateLayout'])" />
          <RailSelect label="标签样式" :model-value="d.tagStyle" :options="TAG_OPTIONS" @update:model-value="(v: string) => set('tagStyle', v as DesignTokens['tagStyle'])" />
          <RailSelect label="技能呈现" :model-value="d.skillDisplay" :options="SKILL_OPTIONS" @update:model-value="(v: string) => set('skillDisplay', v as DesignTokens['skillDisplay'])" />
          <RailSelect label="联系方式排布" :model-value="d.contactLayout" :options="CONTACT_OPTIONS" @update:model-value="(v: string) => set('contactLayout', v as DesignTokens['contactLayout'])" />
        </div>

        <RailSlider label="页边距" :model-value="d.margin" :min="0" :max="30" :step="1" unit="mm" @update:model-value="(v: number) => set('margin', v)" />
        <RailSlider label="侧栏宽度" :model-value="d.sidebarWidth" :min="40" :max="90" :step="1" unit="mm" :disabled="!isSideLayout" @update:model-value="(v: number) => set('sidebarWidth', v)" />
        <RailSlider label="章节间距" :model-value="d.sectionGap" :min="0.4" :max="2.6" :step="0.05" unit="em" :precision="2" @update:model-value="(v: number) => set('sectionGap', v)" />
        <RailSlider label="条目间距" :model-value="d.entryGap" :min="0.2" :max="2" :step="0.05" unit="em" :precision="2" @update:model-value="(v: number) => set('entryGap', v)" />

        <RailSwitch label="章节自动编号" :model-value="d.sectionNumbering" @update:model-value="(v: boolean) => set('sectionNumbering', v)" />
        <RailSwitch label="条目之间加分隔线" :model-value="d.entryRule" @update:model-value="(v: boolean) => set('entryRule', v)" />
        <RailSwitch label="教育 / 奖项双列排布" :model-value="d.compactGrid" @update:model-value="(v: boolean) => set('compactGrid', v)" />
        <RailSwitch label="联系方式带字段名" :model-value="d.showContactLabels" @update:model-value="(v: boolean) => set('showContactLabels', v)" />
        <div v-if="d.showContactLabels" class="ctl-grid mt-1">
          <RailSwitch
            v-for="key in CONTACT_FIELD_KEYS"
            :key="key"
            :label="`${FIELD_LABELS[key]}标签`"
            :model-value="d.contactLabelFields[key] !== false"
            @update:model-value="(v: boolean) => setContactLabel(key, v)"
          />
        </div>
        <p v-if="d.showContactLabels" class="hint mb-1">关闭某一项后，该栏只保留内容，不再显示冒号前的字段名。</p>
      </section>

      <!-- 05 证件照 -->
      <section class="rail-group">
        <div class="rail-group-head">
          <span class="rail-group-index">05</span>
          <span class="rail-group-title">证件照</span>
          <span class="rail-group-note">只存本机</span>
        </div>

        <RailSwitch label="在简历中显示照片" :model-value="d.photoShow" @update:model-value="(v: boolean) => set('photoShow', v)" />
        <div class="ctl">
          <div class="ctl-label"><span>照片形状</span></div>
          <el-select v-model="photoShapeProxy" :options="PHOTO_SHAPE_OPTIONS" size="small" />
        </div>
        <RailSlider label="照片边长" :model-value="d.photoSize" :min="14" :max="55" :step="1" unit="mm" :disabled="!d.photoShow" @update:model-value="(v: number) => set('photoSize', v)" />
        <RailSelect label="照片位置" :model-value="d.photoPosition" :options="PHOTO_POSITION_OPTIONS" :disabled="!d.photoShow" @update:model-value="(v: string) => set('photoPosition', v as DesignTokens['photoPosition'])" />
        <p class="hint">照片在你的设备里裁剪与保存，不会上传到任何服务器；投递前可按岗位要求决定是否显示。</p>
      </section>

      <!-- 06 信息显隐 -->
      <section class="rail-group">
        <div class="rail-group-head">
          <span class="rail-group-index">06</span>
          <span class="rail-group-title">信息显隐</span>
          <span class="rail-group-note">按岗位取舍</span>
        </div>
        <div class="ctl-grid">
          <RailSwitch
            v-for="key in FIELD_KEYS"
            :key="key"
            :label="FIELD_LABELS[key]"
            :model-value="store.data.meta.fields[key] !== false"
            @update:model-value="(v: boolean) => store.toggleField(key, v)"
          />
        </div>
        <p class="hint mt-1">隐藏的字段不会出现在预览与任何导出文件里，内容仍然保留，随时可以打开。</p>
      </section>

      <!-- 07 模块顺序 -->
      <section class="rail-group">
        <div class="rail-group-head">
          <span class="rail-group-index">07</span>
          <span class="rail-group-title">模块顺序与显隐</span>
          <el-button size="small" text type="primary" class="!ml-auto" @click="useSuggestedOrder">推荐排序</el-button>
        </div>

        <div
          v-for="(key, index) in store.data.meta.sectionOrder"
          :key="key"
          class="section-row"
          :class="{ 'is-dragging': dragKey === key, 'is-over': overKey === key, 'is-hidden': isHidden(key) }"
          draggable="true"
          @dragstart="dragKey = key"
          @dragend="dragKey = null; overKey = null"
          @dragover.prevent="overKey = key"
          @dragleave="overKey === key && (overKey = null)"
          @drop.prevent="onDrop(key)"
        >
          <span class="section-grip">⠿</span>
          <input
            v-if="editingKey === key"
            v-model="editingText"
            class="section-name min-w-0 rounded border border-cobalt bg-white px-1 py-0.5 text-[11.5px] outline-none"
            @keyup.enter="commitEdit"
            @blur="commitEdit"
            @vue:mounted="($event: any) => $event.el?.focus?.()"
          />
          <span v-else class="section-name truncate" :title="sectionLabel(key)" @dblclick="startEdit(key)">
            {{ sectionLabel(key) }}
          </span>
          <el-button size="small" text :icon="EditPen" title="重命名" @click="startEdit(key)" />
          <el-button size="small" text :icon="View" title="显示 / 隐藏" :class="isHidden(key) ? 'opacity-40' : ''" @click="store.toggleSectionHidden(key)" />
          <el-button size="small" text :icon="ArrowUp" :disabled="index === 0" title="上移" @click="store.moveSection(index, -1)" />
          <el-button size="small" text :icon="ArrowDown" :disabled="index === store.data.meta.sectionOrder.length - 1" title="下移" @click="store.moveSection(index, 1)" />
          <el-button
            v-if="key.startsWith('custom:')"
            size="small"
            text
            type="danger"
            :icon="Delete"
            title="删除自定义模块"
            @click="store.removeCustomSection(key)"
          />
        </div>

        <p class="hint mb-2">拖动调整顺序，双击名称可改名（例如把「工作 / 实习经历」改成「工作经历」）。</p>

        <div class="rounded-lg border border-dashed border-paper-3 bg-paper-1 p-2">
          <div class="ctl-label"><span>新增自定义模块</span></div>
          <el-input v-model="newSectionTitle" size="small" placeholder="模块名称，如「论文发表」" class="mb-2" @keyup.enter="addSection()" />
          <el-select v-model="newSectionKind" :options="SECTION_KIND_OPTIONS" size="small" class="mb-2" />
          <div class="chip-row mb-2">
            <button v-for="s in QUICK_SECTIONS" :key="s" type="button" class="chip" @click="addSection(s)">{{ s }}</button>
          </div>
          <el-button size="small" type="primary" class="w-full" @click="addSection()">添加模块</el-button>
        </div>
      </section>

      <!-- 08 我的样式 -->
      <section class="rail-group">
        <div class="rail-group-head">
          <span class="rail-group-index">08</span>
          <span class="rail-group-title">我的样式</span>
          <span class="rail-group-note">{{ store.data.meta.presets.length }} 套</span>
        </div>

        <RailSwitch
          label="切换模板时保留我的个性化"
          :model-value="store.data.meta.keepPersonalization"
          hint="关闭后切换模板会完全采用该模板的默认排版"
          @update:model-value="(v: boolean) => store.setKeepPersonalization(v)"
        />

        <div class="mb-2 flex gap-2">
          <el-input v-model="presetName" size="small" placeholder="样式名称" class="!flex-1" @keyup.enter="saveCurrentStyle" />
          <el-button size="small" type="primary" @click="saveCurrentStyle">保存</el-button>
        </div>

        <div v-for="p in store.data.meta.presets" :key="p.id" class="preset-row">
          <span class="preset-dot" :style="{ background: String(p.tokens.themeColor ?? d.themeColor) }" />
          <input
            v-if="renamingId === p.id"
            :ref="setRenameInput"
            v-model="renameValue"
            type="text"
            class="preset-rename"
            maxlength="24"
            aria-label="样式名称"
            @keyup.enter="commitRename"
            @keyup.esc="cancelRename"
            @blur="commitRename"
          />
          <span v-else class="preset-name" :title="`${p.name} · 双击可重命名`" @dblclick="renameStyle(p.id, p.name)">{{ p.name }}</span>
          <el-button size="small" text type="primary" @click="store.applyPreset(p.id)">应用</el-button>
          <el-button
            size="small"
            text
            :icon="EditPen"
            :title="renamingId === p.id ? '完成重命名' : '重命名'"
            @mousedown="(e: MouseEvent) => { if (renamingId === p.id) e.preventDefault() }"
            @click="renamingId === p.id ? commitRename() : renameStyle(p.id, p.name)"
          />
          <el-button size="small" text type="danger" :icon="Delete" title="删除" @click="store.deletePreset(p.id)" />
        </div>

        <p v-if="!store.data.meta.presets.length" class="hint">
          调出满意的排版后点「保存」，它会跟着简历数据一起存下来，换设备导入即可复用。
        </p>

        <div class="mt-2 flex gap-2">
          <el-button size="small" class="!flex-1" @click="exportStyle">导出样式文件</el-button>
          <el-button size="small" class="!flex-1" @click="styleInput?.click()">导入样式文件</el-button>
        </div>
        <input
          ref="styleInput"
          type="file"
          accept="application/json,.json"
          class="hidden"
          @change="(e: Event) => { const t = e.target as HTMLInputElement; if (t.files?.[0]) onPickStyle(t.files[0]); t.value = '' }"
        />
      </section>
    </div>

    <div class="rail-actions no-print">
      <el-button size="small" @click="randomize"><el-icon class="mr-1"><MagicStick /></el-icon>随机灵感</el-button>
      <el-button size="small" @click="resetAll"><el-icon class="mr-1"><RefreshLeft /></el-icon>恢复默认</el-button>
      <el-button size="small" type="primary" plain @click="saveCurrentStyle"><el-icon class="mr-1"><Star /></el-icon>存为我的样式</el-button>
      <el-button size="small" plain @click="exportStyle"><el-icon class="mr-1"><Download /></el-icon>导出样式</el-button>
    </div>

    <!-- 模板详情抽屉 -->
    <el-drawer v-model="drawerOpen" direction="rtl" size="min(470px, 94vw)" class="design-drawer" :with-header="true">
      <template #header>
        <div v-if="detailPreset">
          <div class="text-[15px] font-bold">{{ detailPreset.label }}</div>
          <div class="text-[11px] opacity-75">{{ detailPreset.group }} · {{ detailPreset.bestFor }}</div>
        </div>
      </template>

      <div v-if="detailPreset && detailDoc" class="work-scroll h-full">
        <div class="border-b border-paper-2 bg-paper-0 p-4">
          <p class="text-[12.5px] leading-relaxed text-ink-700">{{ detailPreset.desc }}</p>
          <div class="mt-2 flex flex-wrap gap-1.5">
            <el-tag size="small" :type="detailPreset.singleColumn ? 'success' : 'warning'" effect="plain">
              {{ detailPreset.singleColumn ? '单栏 · 网申机读友好' : '多栏 · 建议同时导出单栏版本' }}
            </el-tag>
            <el-tag v-for="c in detailPreset.careers.slice(0, 6)" :key="c" size="small" effect="plain" type="info">
              {{ CAREER_INDEX[c]?.label ?? c }}
            </el-tag>
          </div>
          <div v-if="detailTokens" class="mt-3 grid grid-cols-2 gap-x-3 gap-y-1 text-[11.5px] text-ink-500">
            <span>版式：{{ LAYOUT_OPTIONS.find((o) => o.value === detailTokens?.layout)?.label }}</span>
            <span>正文：{{ detailTokens.fontSize }}pt / 行高 {{ detailTokens.lineHeight }}</span>
            <span>页边距：{{ detailTokens.margin }}mm</span>
            <span>字体：{{ FONT_OPTIONS.find((o) => o.value === detailTokens?.fontBody)?.label }}</span>
            <span class="flex items-center gap-1">
              主色
              <i class="inline-block h-3 w-3 rounded" :style="{ background: detailTokens.themeColor }" />
              {{ detailTokens.themeColor }}
            </span>
            <span class="flex items-center gap-1">
              强调
              <i class="inline-block h-3 w-3 rounded" :style="{ background: detailTokens.accentColor }" />
              {{ detailTokens.accentColor }}
            </span>
          </div>
          <el-button type="primary" size="small" class="mt-3 w-full" @click="applyDesign(detailPreset.id); drawerOpen = false">
            使用这套模板
          </el-button>
        </div>

        <div class="p-4">
          <div class="mb-2 text-[11.5px] font-semibold text-ink-500">用你当前的内容实时预览</div>
          <div class="mx-auto overflow-hidden rounded-lg" :style="{ width: '318px', height: '450px', background: '#0b1020' }">
            <div :style="{ transform: 'scale(0.4)', transformOrigin: 'top left', width: '794px' }">
              <PaperSheet :doc="detailDoc" />
            </div>
          </div>
        </div>
      </div>
    </el-drawer>
  </aside>
</template>
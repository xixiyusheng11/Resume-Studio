<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, nextTick, ref, watch } from 'vue'
import MarkdownIt from 'markdown-it'
import { ElMessage } from 'element-plus'
import PaperSheet from '../paper/PaperSheet.vue'
import { useResumeStore } from '@/stores/resume'
import { buildMarkdown } from '@/lib/markdownBuilder'
import { buildPlainText } from '@/lib/plainTextBuilder'
import { DESIGNS, DESIGN_GROUPS, THEME_COLORS } from '@/data/designs'
import { FONT_STACKS } from '@/utils/design'

const store = useResumeStore()
const md = new MarkdownIt({ html: false, linkify: true, breaks: true })

const stage = ref<HTMLElement | null>(null)
const sheetComp = ref<InstanceType<typeof PaperSheet> | null>(null)

const zoom = ref(1)
const autoFit = ref(true)
const viewMode = ref<'paper' | 'md' | 'mdRender' | 'text'>('paper')

const sheetHeightPx = ref(1123)
const sheetWidthPx = ref(794)
const A4_RATIO = 297 / 210

function sheetEl(): HTMLElement | null {
  const el = (sheetComp.value as unknown as { $el?: HTMLElement } | null)?.$el
  return el instanceof HTMLElement ? el : null
}

const pageHeightPx = computed(() => sheetWidthPx.value * A4_RATIO)

const pages = computed(() => {
  // mm 换算成整像素会有 ±1px 误差，正好占满一页时不能误判成两页
  const ratio = sheetHeightPx.value / pageHeightPx.value
  return Math.max(1, Math.ceil(ratio - 0.02))
})

const guides = computed(() =>
  Array.from({ length: Math.max(0, pages.value - 1) }, (_, i) => ({
    id: i + 1,
    top: (i + 1) * pageHeightPx.value * zoom.value
  }))
)

const overflowHint = computed(() => {
  if (pages.value === 1) return '一页 A4，投递最稳妥'
  if (pages.value === 2) return '共 2 页：资深岗位可接受，三年以内经验建议压到一页'
  return `共 ${pages.value} 页：建议精简内容，或调小字号 / 页边距`
})

function measure() {
  const el = sheetEl()
  if (!el) return
  sheetWidthPx.value = el.offsetWidth || 794
  sheetHeightPx.value = el.scrollHeight
}

function updateFit() {
  if (!stage.value) return
  const avail = stage.value.clientWidth - 56
  const fit = Math.min(1.2, Math.max(0.3, avail / sheetWidthPx.value))
  if (autoFit.value) zoom.value = Number(fit.toFixed(2))
}

function zoomBy(delta: number) {
  autoFit.value = false
  zoom.value = Number(Math.min(1.6, Math.max(0.3, zoom.value + delta)).toFixed(2))
}

let ro: ResizeObserver | null = null
let stageRo: ResizeObserver | null = null
onMounted(async () => {
  await nextTick()
  measure()
  updateFit()
  const el = sheetEl()
  if (el && typeof ResizeObserver !== 'undefined') {
    ro = new ResizeObserver(() => measure())
    ro.observe(el)
  }
  // 分栏拖拽/收起改变的是舞台宽度而非纸张尺寸，需要单独监听舞台来重算自适应缩放
  if (stage.value && typeof ResizeObserver !== 'undefined') {
    stageRo = new ResizeObserver(() => updateFit())
    stageRo.observe(stage.value)
  }
  window.addEventListener('resize', onResize)
})

function onResize() {
  measure()
  updateFit()
}

onBeforeUnmount(() => {
  ro?.disconnect()
  stageRo?.disconnect()
  window.removeEventListener('resize', onResize)
})

watch(
  () => store.doc,
  () => {
    measure()
    updateFit()
  },
  // 必须 post-flush：pre-flush 时 DOM 还是上一帧高度，页数会慢一拍
  { deep: true, flush: 'post' }
)

watch(
  () => store.data.meta.designId,
  async () => {
    await nextTick()
    onResize()
  }
)

const mdSource = computed(() => buildMarkdown(store.doc))
const mdHtml = computed(() => keepSpaces(md.render(mdSource.value)))
const plainText = computed(() => buildPlainText(store.doc))

/**
 * Markdown 渲染会把连续空格折叠成一个；把每段文本里第 2 个起的空格换成不换行空格，
 * 浏览器就不会在排版时合并或断行，保证「MD 源码」页看到的就是用户敲的符号。
 */
function keepSpaces(html: string): string {
  return html.replace(/>([^<>]*)</g, (m, seg: string) =>
    /\S/.test(seg) ? '>' + seg.replace(/ {2,}/g, (run: string) => '\u00A0'.repeat(run.length - 1) + ' ') + '<' : m
  )
}

/** null 表示草稿跟随当前简历；一旦用户动手编辑就固定为草稿文本 */
const mdDraft = ref<string | null>(null)
const mdWarnings = ref<string[]>([])
const mdText = computed(() => mdDraft.value ?? mdSource.value)
const mdDirty = computed(() => mdDraft.value !== null && mdDraft.value !== mdSource.value)

watch(mdSource, (_nv, ov) => {
  if (mdDraft.value === ov) mdDraft.value = null
})

function onMdInput(e: Event) {
  mdDraft.value = (e.target as HTMLTextAreaElement).value
}

function applyMd() {
  try {
    const plan = store.applyMarkdown(mdText.value)
    mdWarnings.value = plan.warnings
    mdDraft.value = null
    ElMessage.success(
      plan.warnings.length ? `已应用到简历，有 ${plan.warnings.length} 处需要注意` : '已应用到简历，预览与导出同步更新'
    )
  } catch (err: any) {
    ElMessage.error(err?.message || '应用失败')
  }
}

function revertMd() {
  mdDraft.value = null
  mdWarnings.value = []
}
const zoomPercent = computed(() => `${Math.round(zoom.value * 100)}%`)

const groupedDesigns = computed(() =>
  DESIGN_GROUPS.map((g) => ({ group: g, items: DESIGNS.filter((d) => d.group === g) })).filter((g) => g.items.length)
)

const designLabel = computed(() => store.currentDesign?.label ?? '自定义样式')
const fontLabel = computed(() => FONT_STACKS[store.design.fontBody].label)

const isEmpty = computed(() => !store.data.basic.name.trim() && store.doc.sections.length === 0)

const stageStyle = computed(() => ({
  height: `${sheetHeightPx.value * zoom.value + 8}px`,
  width: `${sheetWidthPx.value * zoom.value}px`
}))

function copyText() {
  const text = viewMode.value === 'text' ? plainText.value : viewMode.value === 'md' ? mdText.value : mdSource.value
  navigator.clipboard
    ?.writeText(text)
    .then(() => ElMessage.success('已复制，可直接粘贴到网申表单'))
    .catch(() => ElMessage.error('当前环境不允许访问剪贴板'))
}
</script>

<template>
  <div class="flex h-full flex-col">
    <div class="preview-toolbar no-print">
      <el-segmented
        v-model="viewMode"
        size="small"
        :options="[
          { label: '简历预览', value: 'paper' },
          { label: 'Markdown', value: 'mdRender' },
          { label: '纯文本', value: 'text' },
          { label: 'MD 源码', value: 'md' }
        ]"
      />

      <template v-if="viewMode === 'paper'">
        <el-select
          :model-value="store.data.meta.designId"
          size="small"
          class="!w-36"
          @update:model-value="(v: unknown) => store.setDesign(String(v))"
        >
          <el-option-group v-for="g in groupedDesigns" :key="g.group" :label="g.group">
            <el-option v-for="item in g.items" :key="item.id" :label="item.label" :value="item.id" />
          </el-option-group>
        </el-select>

        <div class="flex items-center gap-1">
          <button
            v-for="c in THEME_COLORS.slice(0, 6)"
            :key="c.value"
            type="button"
            class="h-4 w-4 rounded-full border transition hover:scale-110"
            :class="store.design.themeColor === c.value ? 'border-lime' : 'border-white/40'"
            :style="{ background: c.value }"
            :title="c.label"
            @click="store.setDesignToken({ themeColor: c.value })"
          />
        </div>

        <button
          v-if="store.personalizationCount"
          type="button"
          class="header-chip"
          title="恢复这套模板的默认排版"
          @click="store.resetDesign()"
        >
          已个性化 {{ store.personalizationCount }} 项 · 点此复原
        </button>

        <div class="ml-auto flex items-center gap-2">
          <el-checkbox v-model="autoFit" size="small" @change="updateFit">自适应</el-checkbox>
          <el-button text size="small" :disabled="zoom <= 0.3" @click="zoomBy(-0.1)"><el-icon><Minus /></el-icon></el-button>
          <el-slider
            v-model="zoom"
            :min="0.3"
            :max="1.6"
            :step="0.05"
            :disabled="autoFit"
            size="small"
            class="!w-20"
            @drag-start="autoFit = false"
          />
          <el-button text size="small" :disabled="zoom >= 1.6" @click="zoomBy(0.1)"><el-icon><Plus /></el-icon></el-button>
          <span class="w-10 text-right text-xs tabular-nums text-white/70">{{ zoomPercent }}</span>
          <el-tag size="small" :type="pages > 2 ? 'warning' : 'success'" effect="dark">{{ pages }} 页 A4</el-tag>
        </div>
      </template>

      <div v-else class="ml-auto flex items-center gap-2">
        <span class="text-[11.5px] text-white/60">
          {{ viewMode === 'text' ? plainText.length : viewMode === 'md' ? mdText.length : mdSource.length }} 字符 · 与导出文件内容一致
        </span>
        <el-button size="small" @click="copyText">复制全文</el-button>
      </div>
    </div>

    <div ref="stage" class="preview-stage work-scroll relative flex-1 p-6">
      <div v-if="isEmpty && viewMode === 'paper'" class="preview-empty">
        这是一张空白的 A4。先在左侧填写姓名与经历，或点顶栏「示例简历」载入一份完整范例；
        右侧控制区可以随时换模板、改配色与版式，内容不会丢。
      </div>
      <div v-show="viewMode === 'paper'" class="relative mx-auto transition-[height] duration-200" :style="stageStyle">
        <div class="preview-zoom-wrapper origin-top-left" :style="{ transform: `scale(${zoom})`, width: `${sheetWidthPx}px` }">
          <PaperSheet ref="sheetComp" :doc="store.doc" />
        </div>
        <div v-for="g in guides" :key="g.id" class="page-guide" :style="{ top: `${g.top}px` }">
          <span>第 {{ g.id + 1 }} 页</span>
        </div>
      </div>

      <div v-if="viewMode === 'md'" class="relative mx-auto max-w-3xl rounded-xl bg-paper-0 p-4 shadow-panel">
        <div class="mb-2 flex flex-wrap items-center gap-2">
          <el-tag v-if="mdDirty" size="small" type="warning" effect="dark">源码已修改 · 未应用</el-tag>
          <el-tag v-else size="small" type="success" effect="plain">与当前简历一致</el-tag>
          <div class="ml-auto flex gap-2">
            <el-button size="small" :disabled="!mdDirty" @click="revertMd">还原为当前简历</el-button>
            <el-button size="small" type="primary" :disabled="!mdDirty" @click="applyMd">应用更改到简历</el-button>
          </div>
        </div>
        <div v-if="mdWarnings.length" class="mb-2 rounded-lg border border-amber-brand/40 bg-amber-soft px-3 py-2">
          <div v-for="(w, i) in mdWarnings" :key="i" class="text-[12px] leading-relaxed text-ink-600">· {{ w }}</div>
        </div>
        <textarea
          :value="mdText"
          class="md-source-editor work-scroll w-full resize-y rounded-lg border border-slate-200 bg-white p-3 font-mono text-[12px] leading-relaxed text-ink-700 focus:border-cobalt focus:outline-none"
          style="min-height: 460px"
          spellcheck="false"
          @input="onMdInput"
        ></textarea>
        <p class="hint mt-2">
          整份简历都能在这里改：姓名、带标签的联系方式（电话：… ｜ 邮箱：…）、各模块标题与正文、要点、技能分组与关键词，
          空格与符号按你敲的原样保留显示。删掉「求职状态：…」这样的字段或整行联系方式，对应栏目会从简历移除；
          重新写上即恢复展示。删掉整个「## 模块」会隐藏该模块，可在右侧控制区找回；应用后如需反悔，用顶栏撤销。
        </p>
      </div>

      <div v-if="viewMode === 'text'" class="relative mx-auto max-w-3xl rounded-xl bg-paper-0 p-4 shadow-panel">
        <pre class="whitespace-pre-wrap break-words text-[12.5px] leading-relaxed text-ink-700">{{ plainText }}</pre>
      </div>

      <div v-if="viewMode === 'mdRender'" class="relative mx-auto max-w-3xl rounded-xl bg-paper-0 p-5 shadow-panel">
        <!-- Markdown 由 markdown-it 渲染，用于核对导出内容 -->
        <div class="md-preview" v-html="mdHtml"></div>
      </div>
    </div>

    <div class="preview-meta no-print">
      <span>{{ overflowHint }}</span>
      <span>·</span>
      <span>{{ designLabel }}</span>
      <span>·</span>
      <span>{{ fontLabel }} {{ store.design.fontSize }}pt / 行高 {{ store.design.lineHeight.toFixed(2) }} / 边距 {{ store.design.margin }}mm</span>
      <span>·</span>
      <span>缩放 {{ zoomPercent }}</span>
    </div>
  </div>
</template>
<script setup lang="ts">
import { computed, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useResumeStore } from '@/stores/resume'
import { SAMPLE_PERSONAS, type SamplePersona } from '@/data/sampleResume'
import { DESIGNS } from '@/data/designs'
import { exportDocx, exportJson, exportMarkdown, exportPdf, exportPlainText, readFileText } from '@/lib/exporters'
import { requestExport } from '@/lib/exportGate'
import { resumeFileName } from '@/utils/download'
import { resetWorkspaceLayout } from '@/composables/useWorkspaceLayout'

const props = defineProps<{ exportTarget: HTMLElement | null }>()

const store = useResumeStore()
const busy = ref<string | null>(null)
const fileInput = ref<HTMLInputElement | null>(null)

const savedLabel = computed(() => {
  if (store.storageError) return '保存遇到问题'
  if (store.saving) return '保存中…'
  if (!store.lastSavedAt) return store.hydrated ? '尚未开始编辑' : '加载中…'
  const time = new Date(store.lastSavedAt)
  return `已自动保存 ${time.toLocaleTimeString('zh-CN', { hour12: false })}`
})

const savedTone = computed(() => (store.storageError ? 'is-error' : store.saving ? 'is-saving' : ''))

async function withBusy<T>(key: string, task: () => Promise<T> | T): Promise<T | undefined> {
  busy.value = key
  try {
    return await task()
  } catch (err: any) {
    ElMessage.error(err?.message || '操作失败')
    return undefined
  } finally {
    busy.value = null
  }
}

function guard(): boolean {
  if (!store.data.basic.name.trim()) {
    ElMessage.warning('建议先填写姓名，导出文件名会用到它')
    return false
  }
  return true
}

function fileName(ext: string): string {
  return resumeFileName(store.doc.name, store.doc.headline, ext)
}

function onExportMarkdown() {
  requestExport({
    kind: 'Markdown',
    title: '导出 Markdown',
    filename: fileName('md'),
    notes: ['内容与「MD 源码」视图一致，可在其中直接编辑后导出', '排版简化为标题与列表，不与纸张 1:1 对应'],
    run: () =>
      withBusy('md', () => {
        const md = exportMarkdown(store.doc)
        ElMessage.success(`Markdown 已导出（${md.length} 字符）`)
      })
  })
}

function onExportMarkdownWithPhoto() {
  if (!store.data.basic.photo) {
    ElMessage.info('还没有上传证件照')
    return
  }
  requestExport({
    kind: 'Markdown',
    title: '导出含证件照的 Markdown',
    filename: fileName('md'),
    notes: ['证件照以 base64 内嵌进文件，体积会明显增大', '部分 Markdown 平台不渲染 dataURL 图片'],
    run: () =>
      withBusy('md-photo', () => {
        exportMarkdown(store.doc, { includePhoto: true })
        ElMessage.success('已导出内联证件照的 Markdown')
      })
  })
}

function onExportDocx() {
  if (!guard()) return
  requestExport({
    kind: 'DOCX',
    title: '导出 DOCX',
    filename: fileName('docx'),
    notes: ['可用 Word / WPS 打开继续编辑', '字号与行高同预览，复杂版式可能轻微重排'],
    run: () =>
      withBusy('docx', async () => {
        await exportDocx(store.doc)
        ElMessage.success('DOCX 已导出，可用 Word / WPS 打开继续编辑')
      })
  })
}

function onExportPdfCanvas() {
  if (!guard()) return
  if (!props.exportTarget) {
    ElMessage.error('导出节点未就绪，请刷新页面后重试')
    return
  }
  requestExport({
    kind: 'PDF',
    title: '直接下载 PDF',
    filename: fileName('pdf'),
    notes: ['版式与预览 1:1 还原', '内容为图像，文字不可选中；正式投递更推荐「打印为 PDF」'],
    run: () =>
      withBusy('pdf', async () => {
        const { pages } = await exportPdf(props.exportTarget as HTMLElement, store.doc)
        ElMessage.success(`PDF 已导出，共 ${pages} 页`)
      })
  })
}

/** 浏览器打印：文字可选、体积更小，适合正式投递 */
function onPrintPdf() {
  requestExport({
    kind: '打印',
    title: '打印为 PDF',
    filename: '由浏览器打印对话框决定',
    notes: ['确认后会打开浏览器打印对话框，目标选择「另存为 PDF」', '文字可选、体积更小，推荐正式投递使用'],
    run: () => {
      const before = document.body.style.overflow
      document.body.style.overflow = 'hidden'
      window.print()
      document.body.style.overflow = before
    }
  })
}

function onExportJson() {
  requestExport({
    kind: 'JSON',
    title: '导出简历数据（JSON 备份）',
    filename: `${(store.data.basic.name || 'resume').replace(/\s+/g, '')}-简历数据.json`,
    notes: ['包含全部内容与排版设置，导入即可完整恢复', '证件照也保存在文件里，请妥善保管'],
    run: () =>
      withBusy('json', () => {
        exportJson(store.exportJson(), store.data.basic.name || 'resume')
        ElMessage.success('简历数据已导出，换设备导入即可继续编辑')
      })
  })
}

function onExportText() {
  requestExport({
    kind: 'TXT',
    title: '导出纯文本',
    filename: fileName('txt'),
    notes: ['适合粘贴进网申表单', '不含排版与证件照'],
    run: () =>
      withBusy('txt', () => {
        exportPlainText(store.doc)
        ElMessage.success('纯文本已导出，适合粘贴进网申表单')
      })
  })
}

async function onPickJson(file: File) {
  try {
    const text = await readFileText(file)
    const parsed = store.importJson(text)
    ElMessage.success(`已导入：${parsed.basic.name || '未命名'} 的简历数据`)
  } catch (err: any) {
    ElMessage.error(`导入失败，请确认是本应用导出的 JSON：${err?.message || err}`)
  }
}

async function onClear() {
  await ElMessageBox.confirm(
    '会清空当前草稿（含证件照）。清空后可以在底部撤销条恢复，也建议先导出 JSON 备份。',
    '一键清空',
    { type: 'warning', confirmButtonText: '确认清空', cancelButtonText: '取消' }
  )
  store.clearAll()
  await store.flushSave()
  ElMessage.success('已清空，可撤销')
}

async function onSample(persona: SamplePersona) {
  if (store.data.basic.name.trim()) {
    await ElMessageBox.confirm('载入示例会覆盖当前内容，可在底部撤销条恢复。建议先导出 JSON 备份。', '载入示例简历', {
      type: 'warning',
      confirmButtonText: '继续载入',
      cancelButtonText: '取消'
    })
  }
  store.loadSample(persona)
  const label = SAMPLE_PERSONAS.find((p) => p.id === persona)?.label ?? ''
  ElMessage.success(`已载入「${label}」示例，${DESIGNS.length} 套模板与全部个性化控件都可以直接试`)
}

function onMore(command: string) {
  if (command === 'json') onExportJson()
  else if (command === 'md-photo') onExportMarkdownWithPhoto()
  else if (command === 'import') fileInput.value?.click()
  else if (command === 'reset-layout') {
    resetWorkspaceLayout()
    ElMessage.success('窗口布局已恢复默认')
  }
}

function onPdfCommand(command: string) {
  if (command === 'pdf') onExportPdfCanvas()
  else onPrintPdf()
}

function onUndo() {
  const label = store.undo()
  if (label) ElMessage.success(`已撤销：${label}`)
}
</script>

<template>
  <header class="app-header no-print">
    <div class="flex items-center gap-2.5">
      <div class="brand-mark">RS</div>
      <div class="leading-tight">
        <div class="brand-title">Resume Studio</div>
        <div class="brand-sub">简历工作台 · {{ DESIGNS.length }} 套职业模板 · 自由个性化</div>
      </div>
    </div>

    <el-popover placement="bottom-start" :width="286" trigger="click">
      <template #reference>
        <button type="button" class="header-chip hidden sm:inline-flex">
          <el-progress
            type="dashboard"
            :width="22"
            :stroke-width="3"
            :show-text="false"
            :percentage="store.completeness.percent"
            color="#c6f24e"
          />
          <span>完成度 {{ store.completeness.done }}/{{ store.completeness.total }}</span>
        </button>
      </template>
      <div class="space-y-1.5">
        <div v-for="c in store.completeness.checks" :key="c.label" class="flex items-center justify-between text-[13px]">
          <span :class="c.done ? 'text-ink-700' : 'text-ink-300'">{{ c.label }}</span>
          <el-tag :type="c.done ? 'success' : 'info'" size="small" effect="light">
            {{ c.done ? '已填写' : '待补充' }}
          </el-tag>
        </div>
        <p class="hint pt-1">清单只作提醒，不影响导出。</p>
      </div>
    </el-popover>

    <div class="ml-auto flex flex-wrap items-center justify-end gap-2">
      <span class="header-chip hidden lg:inline-flex" :title="store.storageError || '草稿自动保存在这台设备上'">
        <i class="save-dot" :class="savedTone" />
        {{ savedLabel }}
      </span>

      <el-button v-if="store.lastUndoable" size="small" text @click="onUndo">
        <el-icon class="mr-1"><RefreshLeft /></el-icon>撤销
      </el-button>

      <el-button-group>
        <el-button size="small" :loading="busy === 'docx'" @click="onExportDocx">DOCX</el-button>
        <el-button size="small" :loading="busy === 'md'" @click="onExportMarkdown">Markdown</el-button>
        <el-button size="small" :loading="busy === 'txt'" @click="onExportText">纯文本</el-button>
      </el-button-group>

      <el-dropdown trigger="click" @command="onPdfCommand">
        <el-button size="small" type="primary" :loading="busy === 'pdf'">
          导出 PDF<el-icon class="el-icon--right"><ArrowDown /></el-icon>
        </el-button>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item command="print">打印为 PDF（文字可选，推荐投递）</el-dropdown-item>
            <el-dropdown-item command="pdf">直接下载 PDF（版式 1:1 还原）</el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>

      <el-dropdown trigger="click" @command="onMore">
        <el-button size="small">更多<el-icon class="el-icon--right"><ArrowDown /></el-icon></el-button>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item command="json">导出简历数据（JSON 备份）</el-dropdown-item>
            <el-dropdown-item command="md-photo">导出含证件照的 Markdown</el-dropdown-item>
            <el-dropdown-item command="import" divided>导入 JSON 备份</el-dropdown-item>
            <el-dropdown-item command="reset-layout" divided>重置窗口布局</el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>

      <el-dropdown trigger="click" @command="(p: unknown) => onSample(p as SamplePersona)">
        <el-button size="small">示例简历<el-icon class="el-icon--right"><ArrowDown /></el-icon></el-button>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item v-for="p in SAMPLE_PERSONAS" :key="p.id" :command="p.id">
              <div class="leading-tight">
                <div class="text-[13px] font-semibold">{{ p.label }}</div>
                <div class="text-[11px] text-ink-500">{{ p.desc }}</div>
              </div>
            </el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>

      <el-button size="small" text class="!text-[#ffb3c0] hover:!text-white" @click="onClear">清空</el-button>
    </div>

    <input
      ref="fileInput"
      type="file"
      accept="application/json,.json"
      class="hidden"
      @change="(e: Event) => { const t = e.target as HTMLInputElement; if (t.files?.[0]) onPickJson(t.files[0]); t.value = '' }"
    />
  </header>
</template>
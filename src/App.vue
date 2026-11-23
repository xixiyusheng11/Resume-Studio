<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import AppHeader from './components/AppHeader.vue'
import EditorPanel from './components/editor/EditorPanel.vue'
import PreviewPane from './components/preview/PreviewPane.vue'
import DesignRail from './components/design/DesignRail.vue'
import ExportConfirm from './components/ExportConfirm.vue'
import PaperSheet from './components/paper/PaperSheet.vue'
import { useResumeStore } from './stores/resume'
import { useWorkspaceLayout, type DragKind } from './composables/useWorkspaceLayout'

const store = useResumeStore()
const { layout, isDesktop, startDrag, nudge, reset } = useWorkspaceLayout()
const mainEl = ref<HTMLElement | null>(null)

const editorStyle = computed(() => {
  if (layout.editorCollapsed) {
    return isDesktop.value
      ? { width: '46px', minWidth: '46px', maxWidth: '46px' }
      : { height: '46px', minHeight: '46px' }
  }
  return isDesktop.value
    ? { width: `${layout.editorPct}%`, minWidth: '280px', maxWidth: 'none' }
    : { height: `${layout.editorVh}vh`, minHeight: '300px' }
})

const railStyle = computed(() => (isDesktop.value ? { width: `${layout.railW}px` } : {}))

function onSplitterKey(e: KeyboardEvent, kind: DragKind) {
  const horizontal = kind === 'editorH'
  const dec = horizontal ? 'ArrowUp' : 'ArrowLeft'
  const inc = horizontal ? 'ArrowDown' : 'ArrowRight'
  if (e.key === dec) {
    e.preventDefault()
    nudge(kind, -1)
  } else if (e.key === inc) {
    e.preventDefault()
    nudge(kind, 1)
  }
}

/** 离屏 A4 节点：始终 100% 尺寸渲染，供 PDF 截图，不受预览缩放影响 */
const exportStage = ref<HTMLElement | null>(null)

function onUndo() {
  const label = store.undo()
  if (label) ElMessage.success(`已撤销：${label}`)
}

function onKeydown(e: KeyboardEvent) {
  if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'z' || e.shiftKey) return
  const el = document.activeElement
  const tag = el?.tagName?.toLowerCase()
  // 输入框里保留系统自带的撤销
  if (tag === 'input' || tag === 'textarea' || (el as HTMLElement | null)?.isContentEditable) return
  if (!store.lastUndoable) return
  e.preventDefault()
  onUndo()
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <!-- 连续点模板/连续导出时提示合并同类、最多叠 3 条，不遮住页眉与工具条 -->
  <el-config-provider :message="{ max: 3, grouping: true, duration: 2600 }">
    <div class="app-shell">
      <AppHeader :export-target="exportStage" />

      <main ref="mainEl" class="app-main">
        <section class="editor-column rise rise-1" :class="{ 'is-collapsed': layout.editorCollapsed }" :style="editorStyle">
          <div v-show="!layout.editorCollapsed" class="pane-body">
            <button type="button" class="pane-toggle" title="收起编辑台，把空间让给预览" @click="layout.editorCollapsed = true">
              <el-icon><DArrowLeft /></el-icon>
            </button>
            <EditorPanel />
          </div>
          <button v-if="layout.editorCollapsed" type="button" class="pane-strip" title="展开编辑台" @click="layout.editorCollapsed = false">
            <el-icon><DArrowRight /></el-icon>
            <span class="pane-strip-label">内容编辑台</span>
          </button>
        </section>

        <div
          v-if="isDesktop && !layout.editorCollapsed"
          class="splitter splitter-v"
          role="separator"
          aria-orientation="vertical"
          aria-label="调整编辑台宽度"
          tabindex="0"
          title="拖动调整比例 · 双击恢复默认 · 方向键微调"
          @pointerdown="startDrag($event, 'editor', mainEl)"
          @dblclick="reset('editor')"
          @keydown="onSplitterKey($event, 'editor')"
        >
          <span class="splitter-grip" />
        </div>
        <div
          v-else-if="!isDesktop && !layout.editorCollapsed"
          class="splitter splitter-h"
          role="separator"
          aria-orientation="horizontal"
          aria-label="调整编辑台高度"
          tabindex="0"
          title="拖动调整高度 · 双击恢复默认"
          @pointerdown="startDrag($event, 'editorH', mainEl)"
          @dblclick="reset('editorH')"
          @keydown="onSplitterKey($event, 'editorH')"
        >
          <span class="splitter-grip" />
        </div>

        <section class="preview-column rise rise-2">
          <PreviewPane />
        </section>

        <div
          v-if="isDesktop && !layout.railCollapsed"
          class="splitter splitter-v"
          role="separator"
          aria-orientation="vertical"
          aria-label="调整个性化控制区宽度"
          tabindex="0"
          title="拖动调整比例 · 双击恢复默认 · 方向键微调"
          @pointerdown="startDrag($event, 'rail', mainEl)"
          @dblclick="reset('rail')"
          @keydown="onSplitterKey($event, 'rail')"
        >
          <span class="splitter-grip" />
        </div>

        <DesignRail v-show="!layout.railCollapsed" class="rise rise-3" :style="railStyle" @collapse="layout.railCollapsed = true" />
        <button v-if="layout.railCollapsed" type="button" class="pane-strip rail-strip" title="展开个性化控制区" @click="layout.railCollapsed = false">
          <el-icon><DArrowLeft /></el-icon>
          <span class="pane-strip-label">个性化控制区</span>
        </button>
      </main>

      <ExportConfirm />

      <div v-if="store.lastUndoable" class="undo-bar rise no-print">
        <el-icon class="text-lime"><RefreshLeft /></el-icon>
        <span class="undo-bar-label">{{ store.lastUndoable.label }}</span>
        <el-button size="small" type="primary" @click="onUndo">撤销</el-button>
        <el-button size="small" text class="!text-white/70" @click="store.dismissUndo()">忽略</el-button>
      </div>

      <!-- 离屏容器只负责藏起来；真正交给光栅化的是内层 .export-page。
           导出时会克隆目标节点并内联它的计算样式，若目标自身带着「移到屏幕外」的定位，
           克隆体也会跑出画布，导出就是一张白纸。 -->
      <div class="export-stage" aria-hidden="true">
        <div ref="exportStage" class="export-page">
          <PaperSheet :doc="store.doc" class="is-export" />
        </div>
      </div>
    </div>
  </el-config-provider>
</template>

<style scoped>
.export-stage {
  position: fixed;
  left: -20000px;
  top: 0;
  width: 210mm;
  z-index: -1;
  pointer-events: none;
}

.export-page {
  width: 210mm;
}

.export-page :deep(.rp-sheet) {
  min-height: auto;
  box-shadow: none;
  margin: 0;
}
</style>

<style>
/* 打印时只保留预览纸张本身 */
@media print {
  .export-stage {
    display: none !important;
  }
}
</style>
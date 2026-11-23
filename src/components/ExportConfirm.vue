<script setup lang="ts">
import { computed } from 'vue'
import { ElMessage } from 'element-plus'
import { pendingExport } from '@/lib/exportGate'
import { useResumeStore } from '@/stores/resume'
import { buildMarkdown } from '@/lib/markdownBuilder'

const store = useResumeStore()

const visible = computed({
  get: () => pendingExport.value !== null,
  set: (v: boolean) => {
    if (!v) pendingExport.value = null
  }
})

const summary = computed(() => {
  const doc = store.doc
  return {
    design: store.currentDesign?.label ?? '自定义样式',
    sections: doc.sections.length,
    chars: buildMarkdown(doc).length,
    photo: doc.photo ? '含证件照' : '无证件照'
  }
})

async function onConfirm() {
  const req = pendingExport.value
  pendingExport.value = null
  if (!req) return
  try {
    await req.run()
  } catch (err: any) {
    ElMessage.error(err?.message || '导出失败')
  }
}
</script>

<template>
  <el-dialog v-model="visible" :title="pendingExport?.title ?? '确认导出'" width="430px" class="export-confirm" append-to-body>
    <template v-if="pendingExport">
      <div class="flex items-center gap-2">
        <el-tag size="small" effect="dark" type="primary">{{ pendingExport.kind }}</el-tag>
        <span class="break-all font-mono text-[12.5px] text-ink-700">{{ pendingExport.filename }}</span>
      </div>

      <div class="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 rounded-lg bg-slate-50 p-3 text-[12.5px] text-ink-500">
        <span>模板：{{ summary.design }}</span>
        <span>模块：{{ summary.sections }} 个</span>
        <span>内容：约 {{ summary.chars }} 字符</span>
        <span>{{ summary.photo }}</span>
      </div>

      <ul class="mt-3 space-y-1.5">
        <li v-for="(note, i) in pendingExport.notes" :key="i" class="flex gap-1.5 text-[12.5px] leading-relaxed text-ink-500">
          <span class="text-lime-deep">·</span>{{ note }}
        </li>
      </ul>
    </template>

    <template #footer>
      <el-button @click="visible = false">取消</el-button>
      <el-button type="primary" autofocus @click="onConfirm">确认导出</el-button>
    </template>
  </el-dialog>
</template>
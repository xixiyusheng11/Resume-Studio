<script setup lang="ts">
import { computed, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useResumeStore } from '@/stores/resume'
import { personaForCareer } from '@/data/sampleResume'
import { exportJson, readFileText } from '@/lib/exporters'
import { requestExport } from '@/lib/exportGate'
import { STORAGE_KEY } from '@/services/repository'

const store = useResumeStore()
const fileInput = ref<HTMLInputElement | null>(null)
const rawJson = ref('')

const draftSize = computed(() => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? `${(raw.length / 1024).toFixed(1)} KB` : '—'
  } catch {
    return '不可用'
  }
})

const backendMode = computed(() => (import.meta.env.VITE_RESUME_API ? '云端同步' : '本机自动保存'))

async function onImportText() {
  if (!rawJson.value.trim()) {
    ElMessage.warning('请先粘贴 JSON 内容')
    return
  }
  try {
    store.importJson(rawJson.value)
    ElMessage.success('已从文本导入简历数据')
  } catch (err: any) {
    ElMessage.error(`解析失败：${err?.message || err}`)
  }
}

async function onPickFile(file: File) {
  try {
    const text = await readFileText(file)
    rawJson.value = text
    store.importJson(text)
    ElMessage.success(`已导入 ${file.name}`)
  } catch (err: any) {
    ElMessage.error(`导入失败：${err?.message || err}`)
  }
}

function onDownloadJson() {
  requestExport({
    kind: 'JSON',
    title: '下载 JSON 备份',
    filename: `${(store.data.basic.name || 'resume').replace(/\s+/g, '')}-简历数据.json`,
    notes: ['包含全部内容与排版设置，导入即可完整恢复', '证件照也保存在文件里，请妥善保管'],
    run: () => {
      exportJson(store.exportJson(), store.data.basic.name || 'resume')
      ElMessage.success('简历数据已导出，换设备导入即可继续编辑')
    }
  })
}

function copyJson() {
  navigator.clipboard
    ?.writeText(store.exportJson())
    .then(() => ElMessage.success('简历 JSON 已复制到剪贴板'))
    .catch(() => ElMessage.error('当前环境不允许剪贴板访问'))
}

async function onClear() {
  await ElMessageBox.confirm('会清空当前草稿（含证件照），可在底部撤销条恢复。建议先导出备份。', '清空草稿', {
    type: 'warning',
    confirmButtonText: '确认清空',
    cancelButtonText: '取消'
  })
  store.clearAll()
  await store.flushSave()
  ElMessage.success('已清空，可撤销')
}
</script>

<template>
  <div class="space-y-4">
    <el-descriptions title="当前草稿" :column="1" border size="small">
      <el-descriptions-item label="保存位置">{{ backendMode }}</el-descriptions-item>
      <el-descriptions-item label="草稿大小">{{ draftSize }}</el-descriptions-item>
      <el-descriptions-item label="我的样式">{{ store.data.meta.presets.length }} 套</el-descriptions-item>
      <el-descriptions-item label="最后保存">
        {{ store.lastSavedAt ? new Date(store.lastSavedAt).toLocaleString('zh-CN') : '尚未保存' }}
      </el-descriptions-item>
    </el-descriptions>

    <el-alert v-if="store.storageError" type="error" :closable="false" show-icon :title="store.storageError" />

    <div>
      <div class="card-title mb-2">导出 / 备份</div>
      <div class="flex flex-wrap gap-2">
        <el-button size="small" @click="onDownloadJson">
          下载 JSON
        </el-button>
        <el-button size="small" @click="copyJson">复制到剪贴板</el-button>
        <el-button size="small" @click="fileInput?.click()">从文件导入</el-button>
      </div>
      <p class="hint mt-2">
        JSON 备份包含完整简历内容、证件照与「我的样式」。换设备时先导出，再到新设备导入即可接着编辑；
        也可以把备份发给朋友，对方导入后能继续修改。
      </p>
    </div>

    <div>
      <div class="card-title mb-2">粘贴 JSON 导入</div>
      <el-input v-model="rawJson" type="textarea" :rows="6" placeholder='{ "version": 1, "basic": { ... } }' resize="vertical" />
      <div class="mt-2 flex gap-2">
        <el-button size="small" type="primary" @click="onImportText">解析并导入</el-button>
        <el-button size="small" @click="rawJson = ''">清空输入</el-button>
      </div>
    </div>

    <input
      ref="fileInput"
      type="file"
      accept="application/json,.json"
      class="hidden"
      @change="
        (e: Event) => {
          const t = e.target as HTMLInputElement
          if (t.files?.[0]) onPickFile(t.files[0])
          t.value = ''
        }
      "
    />

    <el-divider />

    <div>
      <div class="card-title mb-2">快捷操作</div>
      <div class="flex flex-wrap gap-2">
        <el-button size="small" @click="store.loadSample(personaForCareer(store.data.careerId))">载入示例简历</el-button>
        <el-button size="small" @click="store.flushSave()">立即保存</el-button>
        <el-button size="small" type="danger" plain @click="onClear">清空草稿</el-button>
      </div>
      <p class="hint mt-2">清空与载入示例都可以在底部撤销条恢复，「我的样式」不会被清掉。</p>
    </div>
  </div>
</template>

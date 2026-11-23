<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(defineProps<{ modelValue: string[]; placeholder?: string; min?: number; rows?: number }>(), {
  rows: 4
})
const emit = defineEmits<{ (e: 'update:modelValue', v: string[]): void }>()

const text = computed({
  get: () => (props.modelValue ?? []).join('\n'),
  set: (v: string) => emit('update:modelValue', v.split('\n').map((s) => s.replace(/^\s*[-•*]\s*/, '')))
})

const count = computed(() => props.modelValue.filter((s) => s.trim()).length)
</script>

<template>
  <div>
    <el-input
      v-model="text"
      type="textarea"
      :rows="rows"
      resize="vertical"
      :placeholder="
        placeholder ||
        '一行一条，动词开头 + 技术方案 + 量化结果：\n独立设计订单模块表结构与接口，通过联合索引优化，查询响应时间下降 60%'
      "
    />
    <div class="mt-1 flex items-center justify-between">
      <span class="hint">每行会导出为一条项目符号（Markdown / DOCX / PDF 一致）</span>
      <span class="hint">{{ count }} 条</span>
    </div>
  </div>
</template>

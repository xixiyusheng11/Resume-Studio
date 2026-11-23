<script setup lang="ts">
defineProps<{
  label: string
  modelValue: string
  options: { value: string; label: string }[]
  disabled?: boolean
}>()

const emit = defineEmits<{ 'update:modelValue': [value: string] }>()
</script>

<template>
  <div class="ctl">
    <div class="ctl-label"><span>{{ label }}</span></div>
    <el-select
      :model-value="modelValue"
      :options="options"
      size="small"
      :disabled="disabled"
      @update:model-value="(v: unknown) => emit('update:modelValue', String(v))"
    />
  </div>
</template>
<script setup lang="ts">
defineProps<{ label: string; modelValue: boolean; hint?: string }>()
const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>()
</script>

<template>
  <div class="ctl-switch">
    <span :title="hint">{{ label }}</span>
    <el-switch
      :model-value="modelValue"
      size="small"
      @update:model-value="(v: unknown) => emit('update:modelValue', Boolean(v))"
    />
  </div>
</template>
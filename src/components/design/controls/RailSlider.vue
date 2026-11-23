<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    label: string
    modelValue: number
    min: number
    max: number
    step?: number
    unit?: string
    precision?: number
    disabled?: boolean
  }>(),
  { step: 1, unit: '', precision: 0, disabled: false }
)

const emit = defineEmits<{ 'update:modelValue': [value: number] }>()

function fmt(v: number): string {
  return props.precision > 0 ? v.toFixed(props.precision) : String(Math.round(v))
}

function onInput(v: number | number[]) {
  emit('update:modelValue', Array.isArray(v) ? v[0] : v)
}
</script>

<template>
  <div class="ctl">
    <div class="ctl-label">
      <span>{{ label }}</span>
      <span class="ctl-value">{{ fmt(modelValue) }}{{ unit }}</span>
    </div>
    <el-slider
      :model-value="modelValue"
      :min="min"
      :max="max"
      :step="step"
      :disabled="disabled"
      size="small"
      :show-tooltip="false"
      @update:model-value="onInput"
    />
  </div>
</template>
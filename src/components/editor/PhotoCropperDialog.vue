<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { cropImage, loadImage } from '@/utils/image'

const props = defineProps<{ modelValue: boolean; src: string; aspect?: number }>()
const emit = defineEmits<{
  (e: 'update:modelValue', v: boolean): void
  (e: 'done', dataUrl: string, shape: 'square' | 'circle', aspect: number): void
}>()

const STAGE = 300
const OUTPUT = 480

const visible = computed({
  get: () => props.modelValue,
  set: (v: boolean) => emit('update:modelValue', v)
})

const imgEl = ref<HTMLImageElement | null>(null)
const natural = ref({ w: 0, h: 0 })
const zoom = ref(1)
const offset = ref({ x: 0, y: 0 })
const shape = ref<'square' | 'circle'>('square')
const dragging = ref(false)
const loading = ref(false)

/** 圆形证件照强制 1:1，其他规格按传入的高宽比拉伸裁剪框 */
const stageH = computed(() => (shape.value === 'circle' ? STAGE : Math.round(STAGE * (props.aspect ?? 1))))

/** 图片显示尺寸（含缩放） */
const fitScale = computed(() => {
  const { w, h } = natural.value
  if (!w || !h) return 1
  return Math.max(STAGE / w, stageH.value / h)
})
const display = computed(() => {
  const s = fitScale.value * zoom.value
  return { w: natural.value.w * s, h: natural.value.h * s, s }
})

async function prepare(src: string) {
  loading.value = true
  try {
    const img = await loadImage(src)
    natural.value = { w: img.naturalWidth, h: img.naturalHeight }
    zoom.value = 1
    offset.value = { x: 0, y: 0 }
  } catch {
    ElMessage.error('图片加载失败，请换一张试试')
    visible.value = false
  } finally {
    loading.value = false
  }
}

watch(
  () => [props.modelValue, props.src] as const,
  ([open, src]) => {
    if (open && src) prepare(src)
  },
  { immediate: true }
)

/** 拖动范围：保证图片始终覆盖裁剪框 */
function clampX(v: number) {
  const bound = Math.max(0, (display.value.w - STAGE) / 2)
  return Math.min(bound, Math.max(-bound, v))
}
function clampY(v: number) {
  const bound = Math.max(0, (display.value.h - stageH.value) / 2)
  return Math.min(bound, Math.max(-bound, v))
}

let start = { x: 0, y: 0, ox: 0, oy: 0 }
function onPointerDown(e: PointerEvent) {
  dragging.value = true
  start = { x: e.clientX, y: e.clientY, ox: offset.value.x, oy: offset.value.y }
  ;(e.target as HTMLElement).setPointerCapture?.(e.pointerId)
}
function onPointerMove(e: PointerEvent) {
  if (!dragging.value) return
  offset.value = {
    x: clampX(start.ox + (e.clientX - start.x)),
    y: clampY(start.oy + (e.clientY - start.y))
  }
}
function onPointerUp() {
  dragging.value = false
}

watch(zoom, () => {
  offset.value = { x: clampX(offset.value.x), y: clampY(offset.value.y) }
})

const imgStyle = computed(() => ({
  width: `${display.value.w}px`,
  height: `${display.value.h}px`,
  left: `${(STAGE - display.value.w) / 2 + offset.value.x}px`,
  top: `${(stageH.value - display.value.h) / 2 + offset.value.y}px`
}))

async function confirm() {
  // 屏幕坐标 -> 原图像素坐标
  const imgLeft = (STAGE - display.value.w) / 2 + offset.value.x
  const imgTop = (stageH.value - display.value.h) / 2 + offset.value.y
  const w = STAGE / display.value.s
  const h = stageH.value / display.value.s
  try {
    const out = await cropImage(props.src, { x: -imgLeft, y: -imgTop, size: w, height: h }, { output: OUTPUT, shape: shape.value })
    emit('done', out, shape.value, stageH.value / STAGE)
    visible.value = false
  } catch (err: any) {
    ElMessage.error(err?.message || '裁剪失败')
  }
}
void imgEl
</script>

<template>
  <el-dialog v-model="visible" title="裁剪证件照" width="420px" append-to-body :close-on-click-modal="false">
    <div v-loading="loading" class="flex flex-col items-center gap-3">
      <div
        class="relative overflow-hidden rounded-md border border-slate-200 bg-slate-50 select-none"
        :style="{ width: `${STAGE}px`, height: `${stageH}px`, cursor: dragging ? 'grabbing' : 'grab' }"
        @pointerdown="onPointerDown"
        @pointermove="onPointerMove"
        @pointerup="onPointerUp"
        @pointerleave="onPointerUp"
      >
        <img
          v-if="src && natural.w"
          ref="imgEl"
          :src="src"
          alt="待裁剪证件照"
          class="pointer-events-none absolute max-w-none"
          draggable="false"
          :style="imgStyle"
        />
        <!-- 裁剪框即舞台边界：圆形模式下给出圆形参考线 -->
        <div
          class="pointer-events-none absolute inset-0 border-2 border-white/80"
          :class="shape === 'circle' ? 'rounded-full' : 'rounded-sm'"
        />
      </div>

      <div class="w-full">
        <div class="flex items-center gap-2 text-xs text-slate-500">
          <span class="w-10">缩放</span>
          <el-slider v-model="zoom" :min="1" :max="3" :step="0.01" size="small" class="flex-1" />
          <span class="w-12 text-right">{{ zoom.toFixed(2) }}x</span>
        </div>
      </div>

      <div class="flex w-full items-center justify-between">
        <el-radio-group v-model="shape" size="small">
          <el-radio-button value="square">方形</el-radio-button>
          <el-radio-button value="circle">圆形</el-radio-button>
        </el-radio-group>
        <span class="text-xs text-slate-400">拖动图片调整位置，输出 {{ OUTPUT }}×{{ Math.round(OUTPUT * stageH / STAGE) }}</span>
      </div>
    </div>

    <template #footer>
      <el-button @click="visible = false">取消</el-button>
      <el-button type="primary" @click="confirm">应用裁剪</el-button>
    </template>
  </el-dialog>
</template>

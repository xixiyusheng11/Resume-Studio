<script setup lang="ts">
import { computed, ref } from 'vue'
import { ElMessage } from 'element-plus'
import PhotoCropperDialog from './PhotoCropperDialog.vue'
import { useResumeStore } from '@/stores/resume'
import { PHOTO_SPECS, cropImage, loadImage, readFileAsDataURL, specByAspect } from '@/utils/image'

const store = useResumeStore()
const input = ref<HTMLInputElement | null>(null)
const cropVisible = ref(false)
const pendingSrc = ref('')
const busy = ref(false)

const MAX_MB = 8

const aspect = computed(() => store.data.basic.photoAspect ?? 1)
/** 圆形头像只能从方形底图裁出，此时尺寸规格不适用 */
const effectiveRatio = computed(() => (store.data.basic.photoShape === 'circle' ? 1 : aspect.value))

/** 按比例取居中的最大 cover 裁剪框（不留白） */
function coverRect(natW: number, natH: number, ratio: number) {
  let w = natW
  let h = w * ratio
  if (h > natH) {
    h = natH
    w = h / ratio
  }
  return { x: (natW - w) / 2, y: (natH - h) / 2, size: w, height: h }
}

async function onFile(file: File) {
  if (!file.type.startsWith('image/')) {
    ElMessage.error('请选择图片文件（JPG / PNG）')
    return
  }
  if (file.size > MAX_MB * 1024 * 1024) {
    ElMessage.error(`图片过大（>${MAX_MB}MB），建议先用系统工具压缩`)
    return
  }
  busy.value = true
  try {
    const dataUrl = await readFileAsDataURL(file)
    const img = await loadImage(dataUrl)
    const rect = coverRect(img.naturalWidth, img.naturalHeight, effectiveRatio.value)
    // 超大图按输出宽度压缩，控制 localStorage 体积
    const cropped = await cropImage(dataUrl, rect, { output: 480, shape: store.data.basic.photoShape })
    store.updateBasic({ photo: cropped })
    pendingSrc.value = dataUrl
    cropVisible.value = true
    ElMessage.success('照片已按当前规格适配，可继续微调裁剪范围')
  } catch (err: any) {
    ElMessage.error(err?.message || '图片处理失败')
  } finally {
    busy.value = false
  }
}

async function pickSpec(ratio: number) {
  if (ratio === aspect.value) return
  store.updateBasic({ photoAspect: ratio })
  if (!store.data.basic.photo || store.data.basic.photoShape === 'circle') return
  busy.value = true
  try {
    const img = await loadImage(store.data.basic.photo)
    const rect = coverRect(img.naturalWidth, img.naturalHeight, ratio)
    const cropped = await cropImage(store.data.basic.photo, rect, { output: 480, shape: 'square' })
    store.updateBasic({ photo: cropped })
    ElMessage.success(`已按「${specByAspect(ratio).label}」重新适配`)
  } catch (err: any) {
    ElMessage.error(err?.message || '尺寸适配失败')
  } finally {
    busy.value = false
  }
}

function openCrop() {
  if (!store.data.basic.photo) return
  pendingSrc.value = store.data.basic.photo
  cropVisible.value = true
}

function remove() {
  store.updateBasic({ photo: null })
  ElMessage.success('已删除证件照')
}

function onCropped(dataUrl: string, shape: 'square' | 'circle', ratio: number) {
  store.updateBasic({ photo: dataUrl, photoShape: shape, photoAspect: ratio })
}
</script>

<template>
  <div class="rounded-xl border border-paper-2 bg-paper-1 p-3">
    <div class="mb-2 flex items-center justify-between">
      <span class="card-title">证件照</span>
      <el-tooltip content="照片只保存在这台设备上，不会上传到任何服务器" placement="top">
        <el-tag size="small" type="success" effect="plain">不上传服务器</el-tag>
      </el-tooltip>
    </div>

    <div class="flex items-start gap-3">
      <div
        class="grid shrink-0 place-items-center overflow-hidden border border-dashed border-paper-3 bg-white rounded-md"
        :class="store.data.basic.photoShape === 'circle' ? 'rounded-full' : ''"
        :style="{ width: '92px', height: `${Math.round(92 * effectiveRatio)}px` }"
      >
        <img v-if="store.data.basic.photo" :src="store.data.basic.photo" alt="证件照预览" class="h-full w-full object-cover" />
        <el-icon v-else class="text-paper-3" :size="22"><Picture /></el-icon>
      </div>

      <div class="flex flex-1 flex-col gap-2">
        <div class="flex flex-wrap gap-2">
          <el-button size="small" :loading="busy" @click="input?.click()">
            {{ store.data.basic.photo ? '替换照片' : '上传照片' }}
          </el-button>
          <el-button size="small" :disabled="!store.data.basic.photo" @click="openCrop">裁剪</el-button>
          <el-button size="small" :disabled="!store.data.basic.photo" @click="remove">删除</el-button>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <span class="text-xs text-ink-500">尺寸</span>
          <el-segmented
            :model-value="specByAspect(aspect).id"
            size="small"
            :options="PHOTO_SPECS.map((s) => ({ label: s.label, value: s.id }))"
            @update:model-value="(v: unknown) => pickSpec(PHOTO_SPECS.find((s) => s.id === v)?.ratio ?? 1)"
          />
          <span class="hint">{{ store.data.basic.photoShape === 'circle' ? '圆形头像不受尺寸影响' : specByAspect(aspect).id !== 'square' ? `按 ${specByAspect(aspect).label} 比例自动居中裁剪` : '' }}</span>
        </div>
        <div class="flex items-center gap-2">
          <span class="text-xs text-ink-500">形状</span>
          <el-segmented
            v-model="store.data.basic.photoShape"
            size="small"
            :options="[
              { label: '方形', value: 'square' },
              { label: '圆形', value: 'circle' }
            ]"
          />
        </div>
        <div class="flex items-center gap-2">
          <span class="text-xs text-ink-500">在简历中显示</span>
          <el-switch
            :model-value="store.design.photoShow"
            size="small"
            @update:model-value="(v: unknown) => store.setDesignToken({ photoShow: Boolean(v) })"
          />
          <span class="hint">尺寸与形状在本页调整，显示位置与大小在右侧控制区</span>
        </div>
        <p class="hint">社招技术岗通常不放照片，应届 / 服务类岗位可按需要保留。</p>
      </div>
    </div>

    <input
      ref="input"
      type="file"
      accept="image/*"
      class="hidden"
      @change="(e: Event) => { const t = e.target as HTMLInputElement; if (t.files?.[0]) onFile(t.files[0]); t.value = '' }"
    />

    <PhotoCropperDialog v-model="cropVisible" :src="pendingSrc" :aspect="aspect" @done="onCropped" />
  </div>
</template>

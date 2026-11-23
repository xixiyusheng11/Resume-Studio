<script setup lang="ts">
import { computed } from 'vue'
import { useResumeStore } from '@/stores/resume'
import { getCareer } from '@/data/careers'
import BulletsEditor from './BulletsEditor.vue'

const store = useResumeStore()
const rolePlaceholder = computed(() => {
  const career = getCareer(store.data.careerId)
  if (!career) return '例如：与投递岗位一致的职位名'
  const alias = career.aliases[career.aliases.length - 1] ?? career.label
  return `例如：${alias}`
})
</script>

<template>
  <div class="space-y-3">
    <div v-for="(row, i) in store.data.experiences" :key="row.id" class="rounded-lg border border-slate-200 bg-white p-3">
      <div class="mb-2 flex items-center gap-2">
        <el-tag size="small" effect="plain" type="info">经历 {{ i + 1 }}</el-tag>
        <div class="ml-auto flex gap-0.5">
          <el-button text size="small" :disabled="i === 0" @click="store.moveRow('experiences', i, -1)"><el-icon><Top /></el-icon></el-button>
          <el-button text size="small" :disabled="i === store.data.experiences.length - 1" @click="store.moveRow('experiences', i, 1)"><el-icon><Bottom /></el-icon></el-button>
          <el-button text size="small" type="danger" @click="store.removeRow('experiences', row.id)"><el-icon><Delete /></el-icon></el-button>
        </div>
      </div>

      <div class="grid grid-cols-1 gap-x-3 gap-y-1 sm:grid-cols-2">
        <el-form-item label="公司">
          <el-input v-model="row.company" placeholder="例如：某公司 · 所属部门" />
        </el-form-item>
        <el-form-item label="职位">
          <el-input v-model="row.role" :placeholder="rolePlaceholder" />
        </el-form-item>
        <el-form-item label="起止时间" class="sm:col-span-2">
          <div class="flex w-full items-center gap-2">
            <el-input v-model="row.startDate" placeholder="2023.07" />
            <span class="text-slate-400">–</span>
            <el-input v-model="row.endDate" placeholder="留空表示至今" />
          </div>
        </el-form-item>
      </div>

      <el-form-item label="工作内容" class="!mb-0">
        <BulletsEditor v-model="row.bullets" />
      </el-form-item>
    </div>

    <el-button size="small" @click="store.appendRow('experiences')">
      <el-icon><Plus /></el-icon>添加工作 / 实习经历
    </el-button>
    <p class="hint">倒序排列，最近一段在最前面；每条要点动词开头，尽量给出可验证的数字。</p>
  </div>
</template>

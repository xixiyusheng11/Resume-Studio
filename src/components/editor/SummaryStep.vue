<script setup lang="ts">
import { computed } from 'vue'
import { useResumeStore } from '@/stores/resume'
import { getCareer } from '@/data/careers'

const store = useResumeStore()
const len = computed(() => store.data.summary.trim().length)
const summaryPlaceholder = computed(() => {
  const career = getCareer(store.data.careerId)
  if (!career) return '务实一点：年限 + 方向 + 代表性能力 + 工作方式。例如：3 年相关经验，负责核心模块设计与落地，习惯用数据说明改动收益……'
  const focus = career.emphasis.slice(0, 2).join('与')
  return `务实一点：年限 + 方向 + 代表性能力 + 工作方式。例如：3 年${career.label}经验，长期负责${focus}，习惯用数据说明改动收益……`
})
</script>

<template>
  <div class="space-y-4">
    <div>
      <div class="mb-1 flex items-center justify-between">
        <span class="card-title">自我评价</span>
        <span class="hint">{{ len }} 字 · 建议 60-120 字</span>
      </div>
      <el-input
        v-model="store.data.summary"
        type="textarea"
        :rows="5"
        resize="vertical"
        :placeholder="summaryPlaceholder"
      />
      <p class="hint mt-1">避免「学习能力强、吃苦耐劳」这类无证据的表述；能对应到经历里的具体事实更有说服力。</p>
    </div>

    <div>
      <div class="card-title mb-1">荣誉奖项（可选）</div>
      <div v-for="row in store.data.awards" :key="row.id" class="mb-2 flex items-center gap-2">
        <el-input v-model="row.name" size="small" placeholder="奖项名称，如 ACM-ICPC 区域赛银奖" />
        <el-input v-model="row.date" size="small" class="!w-28" placeholder="2021.11" />
        <el-input v-model="row.issuer" size="small" class="!w-40" placeholder="颁发机构" />
        <el-button text size="small" type="danger" @click="store.removeRow('awards', row.id)">
          <el-icon><Delete /></el-icon>
        </el-button>
      </div>
      <el-button size="small" @click="store.appendRow('awards')"><el-icon><Plus /></el-icon>添加奖项</el-button>
      <p class="hint mt-1">与岗位相关性弱的奖项（校园歌手等）建议合并到自我评价里带一句。</p>
    </div>
  </div>
</template>

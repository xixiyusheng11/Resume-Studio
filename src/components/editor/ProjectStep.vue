<script setup lang="ts">
import { computed } from 'vue'
import { ElMessage } from 'element-plus'
import { useResumeStore } from '@/stores/resume'
import { getCareer } from '@/data/careers'
import BulletsEditor from './BulletsEditor.vue'

const store = useResumeStore()

const techStackPlaceholder = computed(() => {
  const picked = store.data.techs.slice(0, 4).map((t) => t.name)
  const names = picked.length
    ? picked.join(', ')
    : (getCareer(store.data.careerId)?.recommendedTech.slice(0, 4) ?? ['相关技术一', '相关技术二']).join(', ')
  return `${names}（用逗号分隔，会渲染成标签）`
})

/** 从已选技术栈一键填入项目技术栈，省去重复输入 */
function fillFromSelected(row: { techStack: string }) {
  if (!store.data.techs.length) {
    ElMessage.info('先在「技术栈」页勾选技能')
    return
  }
  row.techStack = store.data.techs.map((t) => t.name).join(', ')
}
</script>

<template>
  <div class="space-y-3">
    <div v-for="(row, i) in store.data.projects" :key="row.id" class="rounded-lg border border-slate-200 bg-white p-3">
      <div class="mb-2 flex items-center gap-2">
        <el-tag size="small" effect="plain" type="info">项目 {{ i + 1 }}</el-tag>
        <div class="ml-auto flex gap-0.5">
          <el-button text size="small" :disabled="i === 0" @click="store.moveRow('projects', i, -1)"><el-icon><Top /></el-icon></el-button>
          <el-button text size="small" :disabled="i === store.data.projects.length - 1" @click="store.moveRow('projects', i, 1)"><el-icon><Bottom /></el-icon></el-button>
          <el-button text size="small" type="danger" @click="store.removeRow('projects', row.id)"><el-icon><Delete /></el-icon></el-button>
        </div>
      </div>

      <div class="grid grid-cols-1 gap-x-3 gap-y-1 sm:grid-cols-2">
        <el-form-item label="项目名称">
          <el-input v-model="row.name" placeholder="例如：一段最能体现岗位能力的核心项目" />
        </el-form-item>
        <el-form-item label="我的角色">
          <el-input v-model="row.role" placeholder="核心开发 / 独立完成 / 项目负责人" />
        </el-form-item>
        <el-form-item label="起止时间" class="sm:col-span-2">
          <div class="flex w-full items-center gap-2">
            <el-input v-model="row.startDate" placeholder="2024.03" />
            <span class="text-slate-400">–</span>
            <el-input v-model="row.endDate" placeholder="2024.09" />
          </div>
        </el-form-item>
      </div>

      <el-form-item label="技术栈">
        <div class="flex w-full gap-2">
          <el-input v-model="row.techStack" :placeholder="techStackPlaceholder" />
          <el-button size="small" @click="fillFromSelected(row)">用已选技能填充</el-button>
        </div>
      </el-form-item>

      <el-form-item label="项目背景（一句话说明规模与目标）">
        <el-input
          v-model="row.description"
          type="textarea"
          autosize
          placeholder="面向内部业务的定时与异步任务调度平台，支撑 200+ 任务，日均调度 12 万次。"
        />
      </el-form-item>

      <el-form-item label="个人职责与成果">
        <BulletsEditor
          v-model="row.highlights"
          placeholder="一行一条，建议结构：做了什么 + 用了什么技术 + 结果量化：
基于 Redis 分布式锁解决多实例重复触发，重复执行次数降为 0"
        />
      </el-form-item>

      <el-form-item label="项目链接（GitHub / 在线演示）" class="!mb-0">
        <el-input v-model="row.link" placeholder="https://github.com/…" />
      </el-form-item>
    </div>

    <el-button size="small" @click="store.appendRow('projects')">
      <el-icon><Plus /></el-icon>添加项目经历
    </el-button>
    <p class="hint">2-3 个最相关的项目即可，按与目标岗位的「相关度」排序，而不是时间倒序。</p>
  </div>
</template>

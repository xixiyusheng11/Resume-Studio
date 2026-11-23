<script setup lang="ts">
import { computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { CAREERS, CAREER_GROUPS } from '@/data/careers'
import { useResumeStore } from '@/stores/resume'
import { recommendedForCareer } from '@/lib/skillGenerator'

const store = useResumeStore()

const groups = CAREER_GROUPS
const current = computed(() => CAREERS.find((c) => c.id === store.data.careerId))
const recommended = computed(() => (current.value ? recommendedForCareer(current.value.id) : { techs: [], tags: [] }))

async function pick(id: string) {
  const prev = store.data.careerId
  const prevLabel = CAREERS.find((c) => c.id === prev)?.label
  const hadTechs = store.data.techs.length > 0
  const label = CAREERS.find((c) => c.id === id)?.label ?? id
  store.setCareer(id)
  if (prev && prev !== id && hadTechs) {
    try {
      await ElMessageBox.confirm(
        `技能区目前还是「${prevLabel}」的组合，是否替换为「${label}」的推荐技能并重新生成描述？手工编辑过的技能描述会保留。`,
        '切换职业方向',
        { confirmButtonText: '替换为推荐技能', cancelButtonText: '保留现有技能', type: 'info' }
      )
      store.applyCareerRecommendation(id)
      ElMessage.success(`已按「${label}」适配技能与描述`)
    } catch {
      ElMessage.info(`已保留现有技能，可在「职业与技能」标签随时调整`)
    }
  } else {
    ElMessage.success(`已选择「${label}」，技能与描述已按岗位自动适配`)
  }
}

function addRecommendedTechs() {
  const before = store.data.techs.length
  store.addTechs(recommended.value.techs)
  const added = store.data.techs.length - before
  ElMessage.success(added ? `已添加 ${added} 项推荐技术栈` : '推荐技术栈已全部添加')
}

function addRecommendedTags() {
  const before = store.data.skillTags.length
  recommended.value.tags.forEach((label) => store.addSkillTag(label))
  const added = store.data.skillTags.length - before
  ElMessage.success(added ? `已添加 ${added} 个岗位关键词` : '推荐关键词已全部添加')
}
</script>

<template>
  <div class="space-y-4">
    <div>
      <div class="mb-1 flex items-center justify-between">
        <span class="card-title">求职职业方向</span>
        <el-button v-if="current" size="small" text @click="store.setCareer('')">清除选择</el-button>
      </div>
      <p class="hint mb-2">选择方向后会自动推荐技能清单与岗位关键词，用于生成技能描述。</p>

      <div v-for="(list, group) in groups" :key="group" class="mb-3">
        <div class="mb-1.5 text-[11px] font-medium uppercase tracking-wide text-slate-400">{{ group }}</div>
        <div class="grid grid-cols-2 gap-2 sm:grid-cols-3">
          <button
            v-for="c in list"
            :key="c.id"
            type="button"
            class="rounded-lg border px-3 py-2 text-left text-[13px] transition"
            :class="
              store.data.careerId === c.id
                ? 'border-transparent text-white shadow-sm'
                : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
            "
            :style="store.data.careerId === c.id ? { background: store.data.meta.themeColor } : {}"
            @click="pick(c.id)"
          >
            <div class="font-medium">{{ c.label }}</div>
            <div class="mt-0.5 text-[11px] opacity-75">{{ c.aliases[0] || '自定义方向' }}</div>
          </button>
        </div>
      </div>
    </div>

    <el-card v-if="current" shadow="never" class="!border-slate-200">
      <template #header>
        <div class="flex items-center justify-between">
          <span class="text-[13px] font-semibold">{{ current.label }} · 推荐配置</span>
          <span class="hint">强调：{{ current.emphasis.join(' / ') }}</span>
        </div>
      </template>

      <div class="space-y-3">
        <div>
          <div class="mb-1 text-xs text-slate-500">推荐技术栈（{{ recommended.techs.length }}）</div>
          <div class="flex flex-wrap gap-1.5">
            <el-tag
              v-for="t in recommended.techs"
              :key="t.name"
              size="small"
              :type="store.isTechSelected(t.name) ? 'success' : 'info'"
              :effect="store.isTechSelected(t.name) ? 'light' : 'plain'"
            >
              {{ t.name }}
            </el-tag>
          </div>
          <el-button size="small" class="mt-2" @click="addRecommendedTechs">添加缺少的推荐技术栈</el-button>
        </div>

        <el-divider class="!my-2" />

        <div>
          <div class="mb-1 text-xs text-slate-500">岗位关键词标签</div>
          <div class="flex flex-wrap gap-1.5">
            <el-tag v-for="tag in current.recommendedTags" :key="tag" size="small" effect="plain">{{ tag }}</el-tag>
          </div>
          <el-button size="small" class="mt-2" @click="addRecommendedTags">添加为技能标签</el-button>
        </div>
      </div>
    </el-card>

    <el-alert v-else type="warning" :closable="false" show-icon>
      <template #title>还没有选择职业方向</template>
      <div class="hint">不影响使用，但选了之后技能描述会更贴近岗位 JD。</div>
    </el-alert>
  </div>
</template>

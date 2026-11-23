<script setup lang="ts">
import { computed, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { useResumeStore } from '@/stores/resume'
import { getCareer } from '@/data/careers'
import { recommendedForCareer, techSentence } from '@/lib/skillGenerator'

const store = useResumeStore()
const newTag = ref('')

const tagPlaceholder = computed(() => {
  const career = getCareer(store.data.careerId)
  const sample = career?.recommendedTags[0]
  return sample ? `输入关键词后回车，如：${sample}` : '输入关键词后回车，如：与岗位相关的核心能力'
})

const lineExample = computed(() => {
  const first = store.data.techs[0] ?? recommendedForCareer(store.data.careerId).techs[0]
  return first ? `例如：${techSentence(first)}` : '例如：掌握某项核心技能，能说明具体应用场景与边界'
})

const SOURCE_LABEL: Record<string, string> = {
  manual: '手写',
  combo: '岗位组合',
  tech: '技术栈'
}

function sourceTag(line: { source: string; edited: boolean }) {
  if (line.edited) return { text: '已编辑', type: 'success' as const }
  if (line.source.startsWith('combo:')) return { text: SOURCE_LABEL.combo, type: 'info' as const }
  if (line.source === 'manual') return { text: SOURCE_LABEL.manual, type: 'warning' as const }
  return { text: SOURCE_LABEL.tech, type: 'info' as const }
}

function regenerate() {
  store.regenerateSkills({ keepManual: true })
  ElMessage.success('已按当前技术栈补充生成')
}

function addTag() {
  const value = newTag.value.trim()
  if (!value) return
  store.addSkillTag(value)
  newTag.value = ''
}
</script>

<template>
  <div class="space-y-4">
    <div>
      <div class="mb-1 flex items-center justify-between">
        <span class="card-title">技能描述（自动生成，可二次编辑）</span>
        <div class="flex gap-1">
          <el-button size="small" text type="primary" @click="regenerate">按技术栈补充</el-button>
          <el-button size="small" text @click="store.addSkillLine()">手写一条</el-button>
        </div>
      </div>

      <div v-if="store.data.skillLines.length" class="space-y-2">
        <div
          v-for="(line, i) in store.data.skillLines"
          :key="line.id"
          class="group rounded-lg border border-slate-200 bg-white p-2"
        >
          <div class="mb-1 flex items-center gap-2">
            <el-tag size="small" :type="sourceTag(line).type" effect="plain">{{ sourceTag(line).text }}</el-tag>
            <span class="text-[11px] text-slate-400">{{ line.source }}</span>
            <div class="ml-auto flex items-center gap-0.5 opacity-0 transition group-hover:opacity-100">
              <el-button text size="small" :disabled="i === 0" @click="store.moveSkillLine(i, -1)">
                <el-icon><Top /></el-icon>
              </el-button>
              <el-button text size="small" :disabled="i === store.data.skillLines.length - 1" @click="store.moveSkillLine(i, 1)">
                <el-icon><Bottom /></el-icon>
              </el-button>
              <el-button text size="small" type="danger" @click="store.removeSkillLine(line.id)">
                <el-icon><Delete /></el-icon>
              </el-button>
            </div>
          </div>
          <el-input
            :model-value="line.text"
            type="textarea"
            autosize
            size="small"
            :placeholder="lineExample"
            @update:model-value="(v: string) => store.updateSkillLine(line.id, v)"
          />
        </div>
      </div>

      <el-empty v-else :image-size="52" description="还没有技能描述，可在「技术栈」页选择技能后一键生成">
        <el-button size="small" @click="regenerate">立即生成</el-button>
      </el-empty>
    </div>

    <div>
      <div class="card-title mb-1">技能清单标签</div>
      <p class="hint mb-2">用短词补充硬技能与软技能关键词，模板中以标签呈现，也有助于机筛命中。</p>
      <div class="mb-2 flex flex-wrap gap-1.5">
        <el-tag
          v-for="tag in store.data.skillTags"
          :key="tag.id"
          closable
          size="small"
          :color="store.data.meta.themeColor"
          style="color: #fff; border: none"
          @close="store.removeSkillTag(tag.id)"
        >
          {{ tag.label }}
        </el-tag>
        <span v-if="!store.data.skillTags.length" class="text-xs text-slate-400">暂无标签</span>
      </div>
      <div class="flex gap-2">
        <el-input v-model="newTag" size="small" :placeholder="tagPlaceholder" @keyup.enter="addTag" />
        <el-button size="small" @click="addTag">添加</el-button>
      </div>
    </div>
  </div>
</template>

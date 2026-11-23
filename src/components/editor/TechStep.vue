<script setup lang="ts">
import { computed, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { findTech, TECH_BY_CATEGORY, TECH_CATEGORIES } from '@/data/techCatalog'
import { getCareer, skillCategoriesForGroup } from '@/data/careers'
import { PROFICIENCIES, type Proficiency, type TechCategoryId } from '@/types/resume'
import { useResumeStore } from '@/stores/resume'

const store = useResumeStore()
const keyword = ref('')
const collapsed = ref<Record<string, boolean>>({})

const career = computed(() => getCareer(store.data.careerId))
const groupCategories = computed(() => skillCategoriesForGroup(career.value?.group ?? '其他'))

/** 本职业相关的技能分类排在最前并默认展开，其余分类默认折叠 */
const orderedCategories = computed(() => {
  const priority = new Map(groupCategories.value.map((id, i) => [id, i]))
  return [...TECH_CATEGORIES].sort((a, b) => {
    const pa = priority.get(a.id as TechCategoryId) ?? 100
    const pb = priority.get(b.id as TechCategoryId) ?? 100
    return pa - pb
  })
})

const filteredCategories = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  return orderedCategories.value
    .map((c) => ({
      category: c,
      items: (TECH_BY_CATEGORY[c.id] || []).filter(
        (t) =>
          !kw ||
          t.name.toLowerCase().includes(kw) ||
          (t.aliases ?? []).some((a) => a.toLowerCase().includes(kw))
      )
    }))
    .filter((g) => g.items.length)
})

function isCollapsed(catId: string): boolean {
  return collapsed.value[catId] ?? !groupCategories.value.includes(catId as TechCategoryId)
}

function toggleCollapse(catId: string) {
  collapsed.value[catId] = !isCollapsed(catId)
}

const recommendedItems = computed(() => {
  const items = (career.value?.recommendedTech ?? [])
    .map((name) => findTech(name))
    .filter((t): t is NonNullable<typeof t> => !!t)
  const seen = new Set<string>()
  return items.filter((t) => !seen.has(t.name) && seen.add(t.name))
})

const pendingRecommended = computed(() => recommendedItems.value.filter((t) => !store.isTechSelected(t.name)))

function addRecommended() {
  if (!pendingRecommended.value.length) return
  store.addTechs(pendingRecommended.value.map((t) => ({ name: t.name, category: t.category, proficiency: '熟悉' })))
  ElMessage.success(`已添加 ${pendingRecommended.value.length} 项本职业推荐技能，熟练度可逐项调整`)
}

const selectedCount = computed(() => store.data.techs.length)

const selectedByCategory = computed(() =>
  TECH_CATEGORIES.map((cat) => ({
    category: cat,
    items: store.data.techs.filter((t) => t.category === cat.id)
  })).filter((g) => g.items.length)
)

const heavyCount = computed(() => store.data.techs.filter((t) => t.proficiency === '精通').length)

function toggle(name: string) {
  const item = findTech(name)
  if (item) store.toggleTech(item)
}

function setLevel(name: string, level: string) {
  store.setProficiency(name, level as Proficiency)
}

function generate(keepManual: boolean) {
  store.regenerateSkills({ keepManual })
  const n = store.data.skillLines.length
  ElMessage.success(n ? `已生成 ${n} 条技能描述，可继续编辑` : '还没有选择技术栈，先勾选几项再生成')
}

const LEVEL_HINT: Record<string, string> = {
  了解: '听说过、用过 Demo',
  熟悉: '日常在用，能独立完成功能',
  掌握: '能解决问题，仍需查资料',
  精通: '被追问底层原理也接得住'
}
</script>

<template>
  <div class="space-y-4">
    <div v-if="career" class="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
      <div class="flex flex-wrap items-center gap-2">
        <span class="text-[13px] font-semibold text-slate-700">{{ career.label }} · 本职业技能模块</span>
        <el-tag size="small" effect="plain" type="info">{{ career.group }}</el-tag>
        <el-button
          v-if="pendingRecommended.length"
          size="small"
          type="primary"
          plain
          class="ml-auto"
          @click="addRecommended"
        >
          一键添加推荐技能（{{ pendingRecommended.length }}）
        </el-button>
      </div>
      <p class="hint mt-1.5">
        已把「{{ career.group }}」相关技能分类排在最前并默认展开；下方推荐来自该岗位的常见要求，勾选后仍可搜索全部 {{ TECH_CATEGORIES.length }} 个分类。
      </p>
      <div v-if="pendingRecommended.length" class="mt-2 flex flex-wrap gap-1.5">
        <button
          v-for="item in pendingRecommended"
          :key="item.name"
          type="button"
          class="rounded-md border border-dashed border-slate-300 bg-white px-2 py-1 text-[12px] text-slate-600 transition hover:border-slate-400 hover:text-slate-800"
          :title="item.subject"
          @click="toggle(item.name)"
        >
          + {{ item.name }}
        </button>
      </div>
    </div>

    <div class="flex items-center gap-2">
      <el-input v-model="keyword" size="small" placeholder="搜索技能 / 技术栈，如 Redis / 医患沟通 / A/B 测试" clearable class="flex-1">
        <template #prefix><el-icon><Search /></el-icon></template>
      </el-input>
      <el-tag size="small" type="info" effect="plain">已选 {{ selectedCount }}</el-tag>
    </div>

    <div class="rounded-lg border border-slate-200">
      <div
        v-for="group in filteredCategories"
        :key="group.category.id"
        class="border-b border-slate-100 last:border-b-0"
      >
        <button
          type="button"
          class="flex w-full items-center justify-between px-3 py-2 text-left hover:bg-slate-50"
          @click="toggleCollapse(group.category.id)"
        >
          <span class="text-[13px] font-medium text-slate-700">
            {{ group.category.label }}
            <el-tag
              v-if="groupCategories.includes(group.category.id)"
              size="small"
              effect="plain"
              class="ml-1.5 !h-4 !px-1 !text-[10px]"
            >本职业</el-tag>
            <span class="ml-1 text-[11px] font-normal text-slate-400">
              {{ group.items.filter((i) => store.isTechSelected(i.name)).length }}/{{ group.items.length }}
            </span>
          </span>
          <el-icon class="text-slate-400 transition" :class="isCollapsed(group.category.id) ? '-rotate-90' : ''">
            <ArrowDown />
          </el-icon>
        </button>

        <div v-show="!isCollapsed(group.category.id)" class="px-3 pb-3">
          <p class="hint mb-2">{{ group.category.hint }}</p>
          <div class="flex flex-wrap gap-1.5">
            <button
              v-for="item in group.items"
              :key="item.name"
              type="button"
              class="rounded-md border px-2 py-1 text-[12px] transition"
              :class="
                store.isTechSelected(item.name)
                  ? 'border-transparent text-white'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
              "
              :style="store.isTechSelected(item.name) ? { background: store.data.meta.themeColor } : {}"
              :title="item.subject"
              @click="toggle(item.name)"
            >
              {{ item.name }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <el-card v-if="selectedCount" shadow="never" class="!border-slate-200">
      <template #header>
        <div class="flex items-center justify-between">
          <span class="text-[13px] font-semibold">熟练度</span>
          <el-tooltip placement="top">
            <template #content>
              <div class="max-w-[240px] text-xs leading-relaxed">
                <div v-for="(v, k) in LEVEL_HINT" :key="k">{{ k }}：{{ v }}</div>
                <div class="mt-1">技术岗简历建议慎写「精通」，写了就要接得住追问。</div>
              </div>
            </template>
            <el-tag v-if="heavyCount" size="small" type="warning" effect="plain">精通 {{ heavyCount }} 项</el-tag>
            <el-icon v-else class="text-slate-400"><InfoFilled /></el-icon>
          </el-tooltip>
        </div>
      </template>

      <div class="space-y-2">
        <div v-for="group in selectedByCategory" :key="group.category.id">
          <div class="mb-1 text-[11px] text-slate-400">{{ group.category.label }}</div>
          <div class="space-y-1">
            <div
              v-for="t in group.items"
              :key="t.name"
              class="flex items-center gap-2 rounded-md border border-slate-100 bg-slate-50/60 px-2 py-1"
            >
              <span class="flex-1 text-[13px] text-slate-700">{{ t.name }}</span>
              <el-segmented
                :model-value="t.proficiency"
                size="small"
                :options="PROFICIENCIES.map((p) => ({ label: p, value: p }))"
                @update:model-value="(v: any) => setLevel(t.name, String(v))"
              />
              <el-button text size="small" type="danger" @click="store.removeTech(t.name)">
                <el-icon><Close /></el-icon>
              </el-button>
            </div>
          </div>
        </div>
      </div>

      <div class="mt-3 flex flex-wrap items-center gap-2">
        <el-button type="primary" size="small" @click="generate(true)">生成技能描述</el-button>
        <el-button size="small" @click="generate(false)">全部重新生成</el-button>
        <span class="hint">「生成」会保留你手工改过的句子；「全部重新生成」以最新技术栈为准。</span>
      </div>
    </el-card>

    <el-empty v-else description="还没有选择技术栈" :image-size="60" />
  </div>
</template>

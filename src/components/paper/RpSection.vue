<script setup lang="ts">
import { computed } from 'vue'
import type { DocSection } from '@/lib/documentTypes'
import type { DesignTokens } from '@/types/design'
import RpEntry from './RpEntry.vue'

const props = withDefaults(
  defineProps<{
    section: DocSection
    design: DesignTokens
    index?: number
    numbered?: boolean
    variant?: 'main' | 'side'
  }>(),
  { index: 0, numbered: false, variant: 'main' }
)

const s = computed(() => props.section)
const d = computed(() => props.design)

const number = computed(() => String(props.index + 1).padStart(2, '0'))

const groups = computed(() => s.value.techGroups ?? [])
const keywords = computed(() => (s.value.tags ?? []).filter(Boolean))
const sentences = computed(() => s.value.entries.filter((e) => !!e.text?.trim()))
const allTechs = computed(() => groups.value.flatMap((g) => g.items))

const display = computed(() => d.value.skillDisplay)
const showGroups = computed(() => display.value === 'groups' || display.value === 'groups-tags')
const showTags = computed(() => display.value === 'groups-tags' || display.value === 'tags')
const tagList = computed(() =>
  display.value === 'tags' ? [...allTechs.value.map((t) => t.name), ...keywords.value] : keywords.value
)
const inlineText = computed(() =>
  allTechs.value.map((t) => `${t.name}（${t.proficiency}）`).join('、')
)

const isGrid = computed(
  () =>
    d.value.compactGrid &&
    (s.value.key === 'education' || s.value.key === 'awards' || s.value.kind === 'lines')
)

const bodyEntries = computed(() => s.value.entries)
</script>

<template>
  <section class="rp-section" :class="[`is-${s.kind}`, { 'is-grid': isGrid, 'is-custom': s.custom }]">
    <h2 class="rp-section-title">
      <span v-if="numbered" class="rp-section-num">{{ number }}</span>
      <span class="rp-section-text">{{ s.title }}</span>
    </h2>

    <div class="rp-section-body">
      <!-- 自我评价 / 纯文本 -->
      <template v-if="s.kind === 'text'">
        <p v-for="(e, i) in bodyEntries" :key="i" class="rp-text">{{ e.text }}</p>
      </template>

      <!-- 技能：分组 / 关键词 / 一行罗列 / 逐条 + 描述句 -->
      <template v-else-if="s.kind === 'skills'">
        <div class="rp-skills">
          <template v-if="showGroups">
            <div v-for="g in groups" :key="g.category.id" class="rp-tech-group">
              <span class="rp-tech-group-label">{{ g.category.label }}</span>
              <span class="rp-tech-group-items">{{
                g.items.map((i) => `${i.name}（${i.proficiency}）`).join('、')
              }}</span>
            </div>
          </template>

          <p v-else-if="display === 'inline' && inlineText" class="rp-tech-inline">{{ inlineText }}</p>

          <div v-else-if="display === 'list' && allTechs.length" class="rp-bullets">
            <div v-for="t in allTechs" :key="t.name" class="rp-bullet">{{ t.name }} · {{ t.proficiency }}</div>
          </div>

          <div v-if="showTags && tagList.length" class="rp-tags">
            <span v-for="t in tagList" :key="t" class="rp-tag">{{ t }}</span>
          </div>

          <div v-if="sentences.length" class="rp-bullets rp-skill-lines">
            <div v-for="(e, i) in sentences" :key="i" class="rp-bullet">{{ e.text }}</div>
          </div>
        </div>
      </template>

      <!-- 自定义「逐条」模块 -->
      <template v-else-if="s.kind === 'lines'">
        <div class="rp-bullets">
          <div v-for="(e, i) in bodyEntries" :key="i" class="rp-bullet">{{ e.text }}</div>
        </div>
      </template>

      <!-- 经历 / 项目 / 教育 / 奖项 / 自定义条目 -->
      <template v-else>
        <div class="rp-entries">
          <RpEntry
            v-for="(e, i) in bodyEntries"
            :key="i"
            :entry="e"
            :design="d"
            :timeline="d.layout === 'timeline'"
          />
        </div>
      </template>
    </div>
  </section>
</template>
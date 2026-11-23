<script setup lang="ts">
import { computed } from 'vue'
import type { DocEntry } from '@/lib/documentTypes'
import type { DesignTokens } from '@/types/design'

const props = withDefaults(
  defineProps<{
    entry: DocEntry
    design: DesignTokens
    timeline?: boolean
  }>(),
  { timeline: false }
)

const title = computed(() => props.entry.title || '')
const tags = computed(() => (props.entry.tags ?? []).filter(Boolean))
const bullets = computed(() => (props.entry.bullets ?? []).filter(Boolean))
const dateLayout = computed(() => props.design.dateLayout)
const period = computed(() => props.entry.period || '')
</script>

<template>
  <div class="rp-entry" :class="{ 'is-timeline': timeline }">
    <div class="rp-entry-head">
      <div class="rp-entry-headline">
        <span class="rp-entry-title">{{ title }}</span>
        <span v-if="entry.subtitle" class="rp-entry-sub">{{ entry.subtitle }}</span>
        <span v-if="period && dateLayout === 'inline'" class="rp-entry-date is-inline">{{ period }}</span>
      </div>
      <span
        v-if="period && (dateLayout === 'right' || dateLayout === 'badge')"
        class="rp-entry-date"
        :class="{ 'is-badge': dateLayout === 'badge' }"
        >{{ period }}</span
      >
    </div>

    <div v-if="period && dateLayout === 'stacked'" class="rp-entry-date is-stacked">{{ period }}</div>

    <p v-if="entry.text" class="rp-entry-text">{{ entry.text }}</p>

    <div v-if="tags.length" class="rp-tags">
      <span v-for="t in tags" :key="t" class="rp-tag">{{ t }}</span>
    </div>

    <div v-if="bullets.length" class="rp-bullets">
      <div v-for="(b, i) in bullets" :key="i" class="rp-bullet">{{ b }}</div>
    </div>

    <p v-if="entry.link" class="rp-entry-text">
      <a class="rp-link" :href="entry.link" target="_blank" rel="noreferrer">{{ entry.link }}</a>
    </p>
  </div>
</template>
<script setup lang="ts">
import { computed } from 'vue'
import type { ResumeDoc } from '@/lib/documentTypes'
import type { DocSection } from '@/lib/documentTypes'
import { buildPaperVars } from '@/utils/design'
import { isDark, mixHex } from '@/utils/color'
import RpSection from './RpSection.vue'

const props = defineProps<{ doc: ResumeDoc }>()

const d = computed(() => props.doc.design)

const isSide = computed(() => d.value.layout === 'sidebar-left' || d.value.layout === 'sidebar-right')

const vars = computed(() => {
  const base = buildPaperVars(d.value)
  const pad = d.value.margin
  const mainPad = isSide.value ? Math.max(pad, 9) : pad
  const sidePad = isSide.value ? Math.max(6, Math.min(10, pad || 9)) : pad
  const bandInk = isDark(d.value.themeColor) ? '#ffffff' : d.value.inkColor
  const nameColor =
    d.value.nameColorMode === 'theme'
      ? base['--rp-theme']
      : d.value.nameColorMode === 'accent'
        ? base['--rp-accent']
        : base['--rp-ink']
  return {
    ...base,
    '--rp-pad': `${pad}mm`,
    '--rp-main-pad': `${mainPad}mm`,
    '--rp-side-pad': `${sidePad}mm`,
    '--rp-band-ink': bandInk,
    '--rp-band-muted': isDark(d.value.themeColor) ? mixHex('#ffffff', d.value.themeColor, 0.78) : d.value.mutedColor,
    '--rp-name-color': nameColor,
    '--rp-photo-aspect': String(props.doc.photoAspect ?? 1),
    padding: isSide.value ? '0' : `${pad}mm`
  }
})

const sideKeys = computed(() => new Set(d.value.sidebarSections))

/** 技能节在侧栏只放分组与关键词，描述句留在主栏，避免窄栏断行 */
function splitSkills(section: DocSection) {
  const groups = section.techGroups ?? []
  const tags = section.tags ?? []
  const sentences = section.entries.filter((e) => !!e.text?.trim())
  return { groups, tags, sentences }
}

const sideSections = computed(() => {
  if (!isSide.value) return []
  return props.doc.sections.filter((s) => {
    if (!sideKeys.value.has(s.key)) return false
    if (s.kind === 'skills') {
      const { groups, tags } = splitSkills(s)
      return groups.length > 0 || tags.length > 0
    }
    return s.entries.length > 0
  })
})

const mainSections = computed(() => {
  if (!isSide.value) return props.doc.sections
  return props.doc.sections.filter((s) => {
    if (!sideKeys.value.has(s.key)) return true
    if (s.kind === 'skills') return splitSkills(s).sentences.length > 0
    return false
  })
})

/** 侧栏里的技能节只渲染分组/关键词部分 */
function sidePayload(section: DocSection): DocSection {
  if (section.kind !== 'skills') return section
  return { ...section, entries: [] }
}

function mainPayload(section: DocSection): DocSection {
  if (section.kind !== 'skills' || !sideKeys.value.has(section.key)) return section
  const { sentences } = splitSkills(section)
  return { ...section, entries: sentences, techGroups: [], tags: [] }
}

const photoInSide = computed(
  () => isSide.value && !!props.doc.photo && d.value.photoPosition === 'sidebar'
)
const photoInHeader = computed(
  () => !isSide.value && !!props.doc.photo && d.value.photoPosition !== 'sidebar' && d.value.photoPosition !== 'none'
)

const sheetClass = computed(() => [
  `rp-layout-${d.value.layout}`,
  `rp-header-${d.value.headerStyle}`,
  `rp-title-${d.value.titleStyle}`,
  `rp-div-${d.value.divider}`,
  `rp-bullet-${d.value.bulletGlyph}`,
  `rp-date-${d.value.dateLayout}`,
  `rp-tag-${d.value.tagStyle}`,
  `rp-contact-${d.value.contactLayout}`,
  `rp-skill-${d.value.skillDisplay}`,
  `rp-photo-${d.value.photoShape}`,
  {
    'rp-has-side': isSide.value,
    'rp-side-right': d.value.layout === 'sidebar-right',
    'rp-numbered': d.value.sectionNumbering || d.value.titleStyle === 'numbered',
    'rp-entry-rule': d.value.entryRule,
    'rp-name-upper': d.value.nameUppercase,
    'rp-labels': d.value.showContactLabels
  }
])

const numbered = computed(() => d.value.sectionNumbering || d.value.titleStyle === 'numbered')

/** 长邮箱/网址在窄栏里按分隔符折行（wbr 是软换行点，不进入文本内容），避免拦腰断词 */
function contactSegments(value: string): string[] {
  return value.split(/(?<=[/@.\-_])/).filter(Boolean)
}
</script>

<template>
  <div class="rp-sheet" :class="sheetClass" :style="vars">
    <!-- 侧栏版式 -->
    <template v-if="isSide">
      <aside class="rp-side">
        <img
          v-if="photoInSide"
          class="rp-photo"
          :class="`is-${doc.photoShape}`"
          :src="doc.photo!"
          alt="证件照"
        />
        <div class="rp-identity">
          <h1 class="rp-name">{{ doc.name }}</h1>
          <p v-if="doc.headline" class="rp-headline">
            {{ doc.headline }}<span v-if="doc.years" class="rp-years"> · {{ doc.years }}</span>
          </p>
        </div>
        <div class="rp-contact">
          <span v-for="c in doc.contacts" :key="c.label" class="rp-contact-item">
            <span v-if="c.showLabel" class="rp-contact-label">{{ c.label }}</span>
            <span class="rp-contact-value"><template v-for="(seg, k) in contactSegments(c.value)" :key="k">{{ seg }}<wbr /></template></span>
          </span>
        </div>
        <RpSection
          v-for="(s, i) in sideSections"
          :key="`side-${s.key}`"
          :section="sidePayload(s)"
          :design="d"
          :index="i"
          :numbered="numbered"
          variant="side"
        />
      </aside>

      <div class="rp-main">
        <RpSection
          v-for="(s, i) in mainSections"
          :key="`main-${s.key}`"
          :section="mainPayload(s)"
          :design="d"
          :index="i"
          :numbered="false"
          variant="main"
        />
      </div>
    </template>

    <!-- 单栏 / 色带 / 时间轴 / 学术 / 紧凑 -->
    <template v-else>
      <header class="rp-header">
        <div class="rp-header-row">
          <img
            v-if="photoInHeader && d.photoPosition === 'header-left'"
            class="rp-photo"
            :class="`is-${doc.photoShape}`"
            :src="doc.photo!"
            alt="证件照"
          />
          <div class="rp-identity">
            <div class="rp-name-row">
              <span v-if="d.headerStyle === 'monogram'" class="rp-monogram">{{ doc.initials }}</span>
              <h1 class="rp-name">{{ doc.name }}</h1>
            </div>
            <p v-if="doc.headline" class="rp-headline">
              {{ doc.headline }}<span v-if="doc.years" class="rp-years"> · {{ doc.years }}</span>
            </p>
          </div>
          <img
            v-if="photoInHeader && d.photoPosition !== 'header-left'"
            class="rp-photo"
            :class="`is-${doc.photoShape}`"
            :src="doc.photo!"
            alt="证件照"
          />
        </div>
        <div class="rp-contact">
          <span v-for="c in doc.contacts" :key="c.label" class="rp-contact-item">
            <span v-if="c.showLabel" class="rp-contact-label">{{ c.label }}</span>
            <span class="rp-contact-value"><template v-for="(seg, k) in contactSegments(c.value)" :key="k">{{ seg }}<wbr /></template></span>
          </span>
        </div>
      </header>

      <RpSection
        v-for="(s, i) in doc.sections"
        :key="s.key"
        :section="s"
        :design="d"
        :index="i"
        :numbered="numbered"
        variant="main"
      />
    </template>
  </div>
</template>
<script setup lang="ts">
import { computed } from 'vue'
import type { DesignPreset } from '@/types/design'
import { presetTokens } from '@/utils/design'
import { isDark, mixHex } from '@/utils/color'

const props = defineProps<{ preset: DesignPreset; active?: boolean }>()

const t = computed(() => presetTokens(props.preset))

const pad = computed(() => `${Math.max(4, (t.value.margin / 210) * 100)}%`)
const sideW = computed(() => `${(t.value.sidebarWidth / 210) * 100}%`)
const isSide = computed(() => t.value.layout === 'sidebar-left' || t.value.layout === 'sidebar-right')
const isBanner = computed(() => t.value.layout === 'banner')
const isTimeline = computed(() => t.value.layout === 'timeline')
const isCompact = computed(() => t.value.layout === 'compact' || t.value.compactGrid)

const lineColor = computed(() => mixHex(t.value.inkColor, t.value.paperColor, 0.3))
const faintColor = computed(() => mixHex(t.value.inkColor, t.value.paperColor, 0.16))
const softColor = computed(() => mixHex(t.value.themeColor, t.value.paperColor, 0.14))
const sideLine = computed(() => mixHex('#ffffff', t.value.sidebarColor, 0.34))
const sideFaint = computed(() => mixHex('#ffffff', t.value.sidebarColor, 0.18))

const nameColor = computed(() =>
  t.value.nameColorMode === 'theme'
    ? t.value.themeColor
    : t.value.nameColorMode === 'accent'
      ? t.value.accentColor
      : t.value.inkColor
)

const bandInk = computed(() => (isDark(t.value.themeColor) ? '#ffffff' : '#101828'))

const pageStyle = computed(() => ({
  background: t.value.paperColor,
  fontFamily: 'inherit'
}))

const headerStyle = computed(() => {
  const base: Record<string, string> = {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    paddingBottom: '4px'
  }
  if (t.value.headerStyle === 'centered') {
    base.flexDirection = 'column'
    base.alignItems = 'center'
  }
  if (t.value.headerStyle === 'band' || isBanner.value) {
    base.background = isBanner.value
      ? `linear-gradient(118deg, ${t.value.themeColor} 0%, ${t.value.themeColor} 52%, ${t.value.accentColor} 160%)`
      : t.value.themeColor
    base.padding = '5px 6px'
    base.margin = `-${pad.value} -${pad.value} 5px`
    base.borderRadius = '0'
  }
  if (t.value.headerStyle === 'rule') {
    base.borderBottom = `1.5px solid ${t.value.themeColor}`
  }
  if (t.value.headerStyle === 'split') {
    base.justifyContent = 'space-between'
  }
  return base
})

const inBand = computed(() => t.value.headerStyle === 'band' || isBanner.value)

const nameBarStyle = computed(() => ({
  height: `${Math.max(4, Math.min(8, t.value.nameScale * 2.4))}px`,
  width: t.value.headerStyle === 'centered' ? '46%' : '42%',
  borderRadius: '1px',
  background: inBand.value ? bandInk.value : nameColor.value,
  opacity: inBand.value ? 0.95 : 1
}))

const headlineBarStyle = computed(() => ({
  height: '2.5px',
  width: '30%',
  borderRadius: '1px',
  background: inBand.value ? bandInk.value : t.value.themeColor,
  opacity: inBand.value ? 0.7 : 0.62
}))

const photoStyle = computed(() => {
  const size = `${Math.max(10, (t.value.photoSize / 210) * 100 * 2.4)}%`
  return {
    width: size,
    aspectRatio: '1 / 1',
    flex: 'none',
    borderRadius: t.value.photoShape === 'circle' ? '50%' : t.value.photoShape === 'rounded' ? '3px' : '1px',
    background: `linear-gradient(140deg, ${mixHex(t.value.themeColor, t.value.paperColor, 0.5)}, ${mixHex(
      t.value.accentColor,
      t.value.paperColor,
      0.4
    )})`
  }
})

const showHeaderPhoto = computed(
  () => t.value.photoShow && (t.value.photoPosition === 'header-left' || t.value.photoPosition === 'header-right')
)
const showSidePhoto = computed(() => t.value.photoShow && t.value.photoPosition === 'sidebar')

const titleStyle = computed(() => {
  const s: Record<string, string> = {
    height: '3px',
    width: '38%',
    borderRadius: '1px',
    background: t.value.titleStyle === 'caps' ? t.value.inkColor : t.value.themeColor
  }
  if (t.value.titleStyle === 'boxed') {
    s.background = softColor.value
    s.height = '6px'
    s.width = '46%'
  }
  if (t.value.titleStyle === 'bar') {
    s.borderLeft = `2px solid ${t.value.themeColor}`
    s.paddingLeft = '2px'
    s.background = 'transparent'
    s.boxShadow = `inset 3px 0 0 0 ${softColor.value}`
    s.height = '5px'
  }
  if (t.value.divider === 'line' || t.value.divider === 'gradient') {
    s.borderBottom = `1px solid ${t.value.divider === 'gradient' ? t.value.accentColor : t.value.themeColor}`
    s.paddingBottom = '2px'
    s.height = '5px'
    s.width = '100%'
    s.background = 'transparent'
    s.boxShadow = `inset 0 -1px 0 0 ${t.value.themeColor}`
  }
  if (t.value.divider === 'dashed') {
    s.borderBottom = `1px dashed ${t.value.themeColor}`
    s.height = '5px'
    s.width = '100%'
    s.background = 'transparent'
  }
  if (t.value.divider === 'double') {
    s.borderBottom = `2px double ${t.value.themeColor}`
    s.height = '6px'
    s.width = '100%'
    s.background = 'transparent'
  }
  if (t.value.divider === 'thick') {
    s.borderBottom = `2px solid ${t.value.themeColor}`
    s.height = '6px'
    s.width = '100%'
    s.background = 'transparent'
  }
  return s
})

const glyphStyle = computed(() => {
  const g = t.value.bulletGlyph
  const base: Record<string, string> = { width: '3px', height: '3px', flex: 'none', marginTop: '1px' }
  if (g === 'none') return { ...base, opacity: '0' }
  if (g === 'dot') return { ...base, borderRadius: '50%', background: t.value.themeColor }
  if (g === 'square') return { ...base, background: t.value.themeColor }
  if (g === 'dash') return { ...base, height: '1px', width: '4px', marginTop: '2px', background: t.value.themeColor }
  if (g === 'chevron' || g === 'arrow')
    return { ...base, height: '1px', width: '4px', marginTop: '2px', background: t.value.accentColor, transform: 'rotate(-24deg)' }
  return { ...base, borderRadius: '50%', background: t.value.accentColor, boxShadow: `0 0 0 1px ${softColor.value}` }
})

const sections = computed(() => {
  const count = t.value.layout === 'compact' ? 5 : 4
  return Array.from({ length: count }, (_, i) => ({
    id: i,
    lines: i === 0 ? 2 : i === 1 ? 3 : 2
  }))
})

const lineWidths = ['94%', '82%', '88%', '70%', '91%', '76%']

function lineStyle(i: number, j: number, side = false) {
  return {
    height: '2px',
    borderRadius: '1px',
    width: lineWidths[(i + j) % lineWidths.length],
    background: side ? sideLine.value : j === 0 ? lineColor.value : faintColor.value
  }
}

const sideSectionStyle = computed(() => ({
  height: '3px',
  width: '62%',
  borderRadius: '1px',
  background: sideFaint.value,
  boxShadow: `inset 0 -1px 0 0 ${mixHex('#ffffff', t.value.sidebarColor, 0.5)}`
}))

const tagStyle = computed(() => {
  const s: Record<string, string> = { height: '4px', width: '22%', borderRadius: '2px' }
  if (t.value.tagStyle === 'solid') s.background = t.value.themeColor
  else if (t.value.tagStyle === 'outline') {
    s.background = 'transparent'
    s.boxShadow = `inset 0 0 0 1px ${t.value.themeColor}`
  } else if (t.value.tagStyle === 'plain') {
    s.background = faintColor.value
    s.height = '2px'
  } else if (t.value.tagStyle === 'pill') {
    s.background = softColor.value
    s.borderRadius = '999px'
  } else s.background = softColor.value
  return s
})

const showTags = computed(() => t.value.skillDisplay === 'tags' || t.value.skillDisplay === 'groups-tags')
</script>

<template>
  <div class="thumb-page" :style="pageStyle">
    <!-- 侧栏版式 -->
    <div
      v-if="isSide"
      :style="{
        display: 'flex',
        flexDirection: t.layout === 'sidebar-right' ? 'row-reverse' : 'row',
        height: '100%'
      }"
    >
      <div :style="{ width: sideW, background: t.sidebarColor, padding: '7px 5px', flex: 'none' }">
        <div v-if="showSidePhoto" :style="{ ...photoStyle, width: '70%', marginBottom: '5px' }" />
        <div :style="{ height: '5px', width: '76%', borderRadius: '1px', background: '#fff', opacity: 0.92 }" />
        <div :style="{ height: '2px', width: '54%', borderRadius: '1px', background: '#fff', opacity: 0.55, marginTop: '3px' }" />
        <div v-for="s in 3" :key="s" :style="{ marginTop: '7px' }">
          <div :style="sideSectionStyle" />
          <div v-for="l in 3" :key="l" :style="{ ...lineStyle(s, l, true), marginTop: '3px' }" />
        </div>
      </div>
      <div :style="{ flex: 1, minWidth: 0, padding: pad }">
        <div :style="headerStyle">
          <div :style="{ flex: 1 }">
            <div :style="nameBarStyle" />
            <div :style="{ ...headlineBarStyle, marginTop: '3px' }" />
          </div>
        </div>
        <div v-for="s in sections" :key="s.id" :style="{ marginTop: s.id === 0 ? '2px' : '6px' }">
          <div :style="titleStyle" />
          <div v-for="l in s.lines" :key="l" :style="{ display: 'flex', gap: '3px', marginTop: '3px' }">
            <span :style="glyphStyle" />
            <span :style="lineStyle(s.id, l)" />
          </div>
        </div>
      </div>
    </div>

    <!-- 单栏 / 通栏 / 时间轴 / 学术 / 紧凑 -->
    <div v-else :style="{ padding: pad, height: '100%', boxSizing: 'border-box' }">
      <div :style="headerStyle">
        <div
          v-if="t.headerStyle === 'monogram'"
          :style="{
            width: '12px',
            height: '12px',
            flex: 'none',
            borderRadius: '3px',
            background: `linear-gradient(140deg, ${t.themeColor}, ${t.accentColor})`
          }"
        />
        <div v-if="showHeaderPhoto && t.photoPosition === 'header-left'" :style="photoStyle" />
        <div :style="{ flex: 1, minWidth: 0 }">
          <div :style="nameBarStyle" />
          <div :style="{ ...headlineBarStyle, marginTop: '3px' }" />
          <div :style="{ display: 'flex', gap: '3px', marginTop: '3px' }">
            <span v-for="c in 3" :key="c" :style="{ height: '2px', width: '18%', borderRadius: '1px', background: inBand ? bandInk : faintColor, opacity: inBand ? 0.6 : 1 }" />
          </div>
        </div>
        <div v-if="showHeaderPhoto && t.photoPosition === 'header-right'" :style="photoStyle" />
      </div>

      <div v-for="s in sections" :key="s.id" :style="{ marginTop: s.id === 0 ? '3px' : '6px' }">
        <div :style="{ display: 'flex', alignItems: 'center', gap: '3px' }">
          <span
            v-if="t.sectionNumbering || t.titleStyle === 'numbered'"
            :style="{ width: '6px', height: '6px', flex: 'none', borderRadius: '2px', background: t.themeColor, opacity: 0.85 }"
          />
          <span :style="{ ...titleStyle, flex: t.divider === 'none' ? 'none' : 1 }" />
        </div>

        <div
          :style="{
            display: isCompact && s.id > 1 ? 'grid' : 'block',
            gridTemplateColumns: '1fr 1fr',
            gap: '3px 6px',
            position: 'relative',
            paddingLeft: isTimeline ? '6px' : '0'
          }"
        >
          <span
            v-if="isTimeline"
            :style="{ position: 'absolute', left: '1px', top: '3px', bottom: '0', width: '1px', background: softColor }"
          />
          <div
            v-for="l in s.lines"
            :key="l"
            :style="{ display: 'flex', gap: '3px', marginTop: '3px', position: 'relative' }"
          >
            <span
              v-if="isTimeline"
              :style="{ position: 'absolute', left: '-6px', top: '0', width: '3px', height: '3px', borderRadius: '50%', background: t.paperColor, boxShadow: `0 0 0 1px ${t.themeColor}` }"
            />
            <span v-else :style="glyphStyle" />
            <span :style="lineStyle(s.id, l)" />
          </div>
          <div v-if="showTags && s.id === 0" :style="{ display: 'flex', gap: '3px', marginTop: '4px' }">
            <span v-for="g in 3" :key="g" :style="tagStyle" />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
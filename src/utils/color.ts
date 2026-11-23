/** 颜色工具：主题色派生色在 JS 里算好写成 CSS 变量，避免依赖 color-mix（导出更稳） */

export function normalizeHex(input: string): string {
  let hex = (input || '').trim().replace('#', '')
  if (hex.length === 3) hex = hex.split('').map((c) => c + c).join('')
  if (!/^[0-9a-fA-F]{6}$/.test(hex)) return '#1d4ed8'
  return `#${hex.toLowerCase()}`
}

function toRgb(hex: string): [number, number, number] {
  const h = normalizeHex(hex).slice(1)
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]
}

/** ratio = 前景占比（0-1） */
export function mixHex(foreground: string, background: string, ratio: number): string {
  const a = toRgb(foreground)
  const b = toRgb(background)
  const out = a.map((v, i) => Math.round(v * ratio + b[i] * (1 - ratio)))
  return `#${out.map((v) => v.toString(16).padStart(2, '0')).join('')}`
}

/** 相对亮度，用于决定文字用深色还是白色 */
export function isDark(hex: string): boolean {
  const [r, g, b] = toRgb(hex)
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.55
}

export interface ThemeVars {
  '--rp-theme': string
  '--rp-theme-soft': string
  '--rp-theme-line': string
  '--rp-theme-mid': string
  '--rp-theme-strong': string
  [key: string]: string
}

export function buildThemeVars(themeColor: string): ThemeVars {
  const theme = normalizeHex(themeColor)
  return {
    '--rp-theme': theme,
    '--rp-theme-soft': mixHex(theme, '#ffffff', 0.1),
    '--rp-theme-line': mixHex(theme, '#ffffff', 0.24),
    '--rp-theme-mid': mixHex(theme, '#ffffff', 0.45),
    '--rp-theme-strong': mixHex(theme, '#000000', 0.85)
  }
}

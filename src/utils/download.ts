/** 触发浏览器下载 */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

export function downloadText(text: string, filename: string, mime = 'text/markdown;charset=utf-8'): void {
  downloadBlob(new Blob([text], { type: mime }), filename)
}

/**
 * 简历文件命名建议：姓名-求职意向-简历，HR 与面试官从文件名即可读到关键信息。
 */
export function resumeFileName(name: string, intention: string, ext: string): string {
  const clean = (s: string) => (s || '').replace(/[\\/:*?"<>|\s]+/g, '').trim()
  const base = [clean(name), clean(intention)].filter(Boolean).join('-')
  return `${base || 'resume'}-简历.${ext}`
}

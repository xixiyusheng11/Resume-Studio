/** 图片只在浏览器本地处理：读取 -> 缩放压缩 -> 可选圆形遮罩 -> 输出 dataURL */

/** 常用证件照规格，ratio 为「高 / 宽」，对应公安部标准尺寸（300dpi） */
export const PHOTO_SPECS: { id: string; label: string; ratio: number; desc: string }[] = [
  { id: 'square', label: '1:1 方图', ratio: 1, desc: '社交平台头像常用' },
  { id: 'one', label: '一寸', ratio: 35 / 25, desc: '25×35mm · 295×413px' },
  { id: 'two', label: '二寸', ratio: 49 / 35, desc: '35×49mm · 413×579px' },
  { id: 'small-two', label: '小二寸', ratio: 45 / 35, desc: '35×45mm · 413×531px' }
]

/** 依据存储的高宽比反查规格，容差 0.02；无匹配返回自定义 */
export function specByAspect(aspect?: number): { id: string; label: string } {
  const hit = PHOTO_SPECS.find((s) => Math.abs(s.ratio - (aspect ?? 1)) < 0.02)
  return hit ?? { id: 'custom', label: `自定义 ${(aspect ?? 1).toFixed(2)}:1` }
}

export interface CropRect {
  x: number
  y: number
  size: number
  /** 高度，缺省与 size 相同（方形裁剪） */
  height?: number
}

export function readFileAsDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('图片解码失败'))
    img.src = src
  })
}

/**
 * 按裁剪框输出证件照。
 * 默认输出宽 480px、按裁剪框比例计算高度，JPEG 质量 0.9，单张约 30-90KB，便于 localStorage 保存。
 */
export function cropImage(
  src: string,
  rect: CropRect,
  options: { output?: number; shape?: 'square' | 'circle'; quality?: number } = {}
): Promise<string> {
  const output = options.output ?? 480
  const shape = options.shape ?? 'square'
  return loadImage(src).then((img) => {
    const rw = rect.size
    const rh = rect.height ?? rect.size
    const outW = output
    const outH = Math.round((output * rh) / rw)
    const canvas = document.createElement('canvas')
    canvas.width = outW
    canvas.height = outH
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('当前浏览器不支持 Canvas')
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, outW, outH)
    if (shape === 'circle') {
      ctx.save()
      ctx.beginPath()
      ctx.ellipse(outW / 2, outH / 2, outW / 2, outH / 2, 0, 0, Math.PI * 2)
      ctx.closePath()
      ctx.clip()
    }
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(img, rect.x, rect.y, rw, rh, 0, 0, outW, outH)
    if (shape === 'circle') ctx.restore()
    return canvas.toDataURL('image/jpeg', options.quality ?? 0.9)
  })
}

export function dataUrlToBase64(dataUrl: string): string {
  const idx = dataUrl.indexOf(',')
  return idx >= 0 ? dataUrl.slice(idx + 1) : dataUrl
}

export function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const raw = atob(dataUrlToBase64(dataUrl))
  const bytes = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i)
  return bytes
}

export function imageFormatFromDataUrl(dataUrl: string): 'jpg' | 'png' {
  return dataUrl.startsWith('data:image/png') ? 'png' : 'jpg'
}

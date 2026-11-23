/** 图片只在浏览器本地处理：读取 -> 缩放压缩 -> 可选圆形遮罩 -> 输出 dataURL */

export interface CropRect {
  x: number
  y: number
  size: number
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
 * 默认输出 480px 见方、JPEG 质量 0.9，单张约 30-80KB，便于 localStorage 保存。
 */
export function cropImage(
  src: string,
  rect: CropRect,
  options: { output?: number; shape?: 'square' | 'circle'; quality?: number } = {}
): Promise<string> {
  const output = options.output ?? 480
  const shape = options.shape ?? 'square'
  return loadImage(src).then((img) => {
    const canvas = document.createElement('canvas')
    canvas.width = output
    canvas.height = output
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('当前浏览器不支持 Canvas')
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, output, output)
    if (shape === 'circle') {
      ctx.save()
      ctx.beginPath()
      ctx.arc(output / 2, output / 2, output / 2, 0, Math.PI * 2)
      ctx.closePath()
      ctx.clip()
    }
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(img, rect.x, rect.y, rect.size, rect.size, 0, 0, output, output)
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

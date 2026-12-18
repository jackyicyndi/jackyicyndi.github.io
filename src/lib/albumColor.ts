export type RGB = [number, number, number]

const SAMPLE_SIZE = 64
const colorCache = new Map<string, Promise<RGB | null>>()

function clamp01(v: number) {
  return v < 0 ? 0 : v > 1 ? 1 : v
}

function luminance([r, g, b]: RGB) {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function rgbToHue(r: number, g: number, b: number) {
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const d = max - min
  if (d < 0.0001) return 0
  if (max === r) return ((g - b) / d + (g < b ? 6 : 0)) * 60
  if (max === g) return ((b - r) / d + 2) * 60
  return ((r - g) / d + 4) * 60
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image()
    img.decoding = 'async'
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error(`无法加载专辑封面：${src}`))
    img.src = src
  })
}

/**
 * 从专辑封面提取主色。
 * 忽略黑/白/灰，按色相聚合；权重兼顾面积和饱和度，避免巨大的白色背景/文字主导。
 * 返回值是 0..1 的 RGB，并提升到适合粒子发光的亮度。
 */
export async function extractDominantColor(src: string): Promise<RGB | null> {
  const cached = colorCache.get(src)
  if (cached) return cached

  const task = (async (): Promise<RGB | null> => {
    try {
      const img = await loadImage(src)
      const canvas = document.createElement('canvas')
      canvas.width = SAMPLE_SIZE
      canvas.height = SAMPLE_SIZE
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      if (!ctx) return null
      ctx.drawImage(img, 0, 0, SAMPLE_SIZE, SAMPLE_SIZE)
      const { data } = ctx.getImageData(0, 0, SAMPLE_SIZE, SAMPLE_SIZE)

      type Bucket = { weight: number; r: number; g: number; b: number }
      const bins: Bucket[] = Array.from({ length: 24 }, () => ({ weight: 0, r: 0, g: 0, b: 0 }))
      let totalWeight = 0
      let fallbackWeight = 0
      let fallbackR = 0
      let fallbackG = 0
      let fallbackB = 0

      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] < 180) continue
        const r = data[i] / 255
        const g = data[i + 1] / 255
        const b = data[i + 2] / 255
        const max = Math.max(r, g, b)
        const min = Math.min(r, g, b)
        if (max < 0.06) continue
        const saturation = max === 0 ? 0 : (max - min) / max
        const value = max

        // 浅灰/白底、阴影先不参与主色聚合
        fallbackWeight += 1
        fallbackR += r
        fallbackG += g
        fallbackB += b
        if (saturation < 0.12) continue

        const hue = rgbToHue(r, g, b)
        const bin = Math.floor((hue / 360) * bins.length) % bins.length
        const weight = saturation * (0.35 + 0.65 * value)
        const bucket = bins[bin]
        bucket.weight += weight
        bucket.r += r * weight
        bucket.g += g * weight
        bucket.b += b * weight
        totalWeight += weight
      }

      let color: RGB | null = null
      if (totalWeight > 0.01) {
        let best = bins[0]
        for (const bucket of bins) {
          if (bucket.weight > best.weight) best = bucket
        }
        if (best.weight > 0.005) {
          color = [best.r / best.weight, best.g / best.weight, best.b / best.weight]
        }
      }

      if (!color && fallbackWeight > 0) {
        color = [fallbackR / fallbackWeight, fallbackG / fallbackWeight, fallbackB / fallbackWeight]
      }
      if (!color) return null

      // 太暗的主色会让收录机失去细节；把粒子用色抬到可见的亮度。
      const lum = luminance(color)
      const lift = Math.min(3.0, 0.58 / Math.max(0.14, lum))
      color = color.map((c) => clamp01(c * lift)) as RGB
      return color
    } catch {
      return null
    }
  })()

  colorCache.set(src, task)
  return task
}

/**
 * 把原始粒子亮度映射到专辑主色的色相上。
 * 保留每个粒子原来的明暗层次，白色高光仍偏亮，深色部分仍偏暗。
 */
export function tintParticleColor(original: RGB, tint: RGB): RGB {
  const originalLum = luminance(original)
  const tintLum = Math.max(0.16, luminance(tint))
  const targetLum = 0.18 + 0.72 * originalLum
  const k = targetLum / tintLum
  const hi = Math.max(original[0], original[1], original[2])
  const lo = Math.min(original[0], original[1], original[2])
  const saturation = hi > 0.001 ? (hi - lo) / hi : 0
  // 银色/白色和蓝色结构仍然跟专辑主色走；金色、琥珀色、红色等彩色小件保留一部分原色。
  const preserve = saturation > 0.35 ? 0.5 : 0.12
  return [
    clamp01(tint[0] * k * (1 - preserve) + original[0] * preserve),
    clamp01(tint[1] * k * (1 - preserve) + original[1] * preserve),
    clamp01(tint[2] * k * (1 - preserve) + original[2] * preserve),
  ]
}

export function colorToCss(color: RGB, alpha = 1) {
  const [r, g, b] = color
  return `rgba(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)}, ${alpha})`
}

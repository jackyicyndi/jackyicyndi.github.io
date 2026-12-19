// 图一风格的矩形磁带录音机，用细小光粒子绘制。
// 局部坐标系：x 向右为正，y 向上为正，总宽约 1.8、总高约 1.0。

export type BoomboxPoint = {
  x: number
  y: number
  sx: number
  sy: number
  arc: number
  color: [number, number, number]
  alpha: number
  size: number
  phase: number
  delay: number
  twinkle: number
}

export type VuMeter = {
  cx: number
  cy: number
  width: number
  height: number
}

export const BOOMBOX_BOUNDS = { minX: -0.9, maxX: 0.9, minY: -0.5, maxY: 0.5 }
export const BOOMBOX_BODY = { minX: -0.86, maxX: 0.86, minY: -0.46, maxY: 0.46, radius: 0.028 }
// 磁带窗尺寸严格跟随 tape 贴图的 560:354 比例
export const BOOMBOX_TAPE = { cx: -0.47, cy: 0.135, width: 0.64, height: 0.4045 }

export const BOOMBOX_VUS: VuMeter[] = [
  { cx: 0.18, cy: 0.31, width: 0.34, height: 0.18 },
  { cx: 0.56, cy: 0.31, width: 0.34, height: 0.18 },
]
export const BOOMBOX_BRAND_PLATE = { minX: -0.83, minY: 0.374, maxX: -0.55, maxY: 0.453 }
export const BOOMBOX_COUNTER = { minX: -0.4, minY: 0.407, maxX: -0.22, maxY: 0.443 }
export const BOOMBOX_BIG_KNOB = { cx: 0.67, cy: -0.17, r: 0.15 }
export const BOOMBOX_SMALL_KNOBS = [
  { cx: 0.13, cy: -0.19, r: 0.055 },
  { cx: 0.27, cy: -0.19, r: 0.055 },
  { cx: 0.41, cy: -0.19, r: 0.055 },
]
export const BOOMBOX_JACK = { cx: 0.36, cy: -0.34, r: 0.028 }
export const BOOMBOX_REC = { cx: 0.79, cy: 0.43, r: 0.008 }

// VU 表指针几何（归一化坐标）
export const VU_NEEDLE_SWEEP = 0.58
export const VU_PIVOT_Y_RATIO = -0.24
export const VU_NEEDLE_LENGTH_RATIO = 0.7
export const VU_TICK_INNER_RATIO = 0.49
export const VU_TICK_OUTER_RATIO = 0.61

// 细粒子画法参数：树页、播放器页、转场共用
export const BOOMBOX_ALPHA_SCALE = 1.0
export const BOOMBOX_RADIUS_SCALE = 0.48
export const BOOMBOX_GLOW_SCALE = 2.0

// 像星星一样缓慢呼吸：整体 3% 微亮 + 每个光点 10% 慢速闪烁
export function boomboxSparkle(seconds: number, phase: number, speed: number) {
  const breath = 0.97 + 0.03 * Math.sin(seconds * 0.55)
  const twinkle = 0.9 + 0.1 * Math.sin(seconds * speed + phase)
  return breath * twinkle
}

const SILVER: [number, number, number] = [0.83, 0.9, 1]
const WHITE: [number, number, number] = [1, 1, 1]
const DIM: [number, number, number] = [0.4, 0.55, 0.85]
const DARK: [number, number, number] = [0.22, 0.34, 0.6]
const GOLD: [number, number, number] = [1, 0.8, 0.48]
const AMBER: [number, number, number] = [1, 0.68, 0.4]
const WARM: [number, number, number] = [1, 0.78, 0.54]
const RED: [number, number, number] = [1, 0.34, 0.3]

type RawPoint = {
  x: number
  y: number
  color: [number, number, number]
  alpha: number
  size: number
}

export function vuNeedleGeometry(vu: VuMeter) {
  const pivotX = vu.cx
  const pivotY = vu.cy + VU_PIVOT_Y_RATIO * vu.height
  const length = vu.height * VU_NEEDLE_LENGTH_RATIO
  return { pivotX, pivotY, length }
}

type TextBitmap = {
  width: number
  points: { x: number; y: number }[]
}

const TEXT_BITMAP_CACHE = new Map<string, TextBitmap>()

// 把文字栅格化成细小粒子点，保证品牌/标签也是粒子质感。
function getTextBitmap(text: string, height: number, step: number): TextBitmap | null {
  const key = `${text}｜${height}｜${step}`
  const cached = TEXT_BITMAP_CACHE.get(key)
  if (cached) return cached
  if (typeof document === 'undefined') return null

  const fontPx = 96
  const font = `700 ${fontPx}px "Segoe UI", Arial, sans-serif`
  const probe = document.createElement('canvas')
  const probeCtx = probe.getContext('2d')
  if (!probeCtx) return null
  probeCtx.font = font
  const width = Math.max(1, Math.ceil(probeCtx.measureText(text).width))
  probe.width = width + 8
  probe.height = Math.ceil(fontPx * 1.35)
  const ctx = probe.getContext('2d')
  if (!ctx) return null
  ctx.font = font
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = '#fff'
  ctx.fillText(text, 4, fontPx)
  const { data } = ctx.getImageData(0, 0, probe.width, probe.height)

  const samples: { x: number; y: number }[] = []
  let minX = Infinity
  let maxX = -Infinity
  let minY = Infinity
  let maxY = -Infinity
  for (let y = 0; y < probe.height; y += step) {
    for (let x = 0; x < probe.width; x += step) {
      const alpha = data[(y * probe.width + x) * 4 + 3]
      if (alpha <= 128) continue
      const px = x + step * 0.5
      const py = y + step * 0.5
      samples.push({ x: px, y: py })
      minX = Math.min(minX, px)
      maxX = Math.max(maxX, px)
      minY = Math.min(minY, py)
      maxY = Math.max(maxY, py)
    }
  }
  if (!samples.length || !Number.isFinite(minX)) return null
  const scale = height / Math.max(1, maxY - minY)
  const points = samples.map((p) => ({
    x: (p.x - minX) * scale,
    y: (p.y - minY) * scale,
  }))
  const bitmap: TextBitmap = { width: (maxX - minX) * scale, points }
  TEXT_BITMAP_CACHE.set(key, bitmap)
  return bitmap
}

export function buildBoomboxPoints(): BoomboxPoint[] {
  const raw: RawPoint[] = []
  let seed = 987654321
  const rand = () => {
    seed += 0x6d2b79f5
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const push = (
    x: number,
    y: number,
    color: [number, number, number],
    alpha: number,
    size: number
  ) => {
    raw.push({ x, y, color, alpha, size })
  }
  const jitter = (v: number) => v + (rand() - 0.5) * 0.0008

  const line = (
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    color: [number, number, number],
    alpha: number,
    size: number,
    spacing = 0.0095
  ) => {
    const len = Math.hypot(x1 - x0, y1 - y0)
    const n = Math.max(2, Math.round(len / (spacing * 0.6)))
    for (let i = 0; i <= n; i++) {
      const t = i / n
      push(jitter(x0 + (x1 - x0) * t), jitter(y0 + (y1 - y0) * t), color, alpha, size)
    }
  }
  const arc = (
    cx: number,
    cy: number,
    r: number,
    a0: number,
    a1: number,
    color: [number, number, number],
    alpha: number,
    size: number,
    spacing = 0.0095
  ) => {
    const len = Math.abs(a1 - a0) * r
    const n = Math.max(2, Math.round(len / (spacing * 0.6)))
    for (let i = 0; i <= n; i++) {
      const a = a0 + ((a1 - a0) * i) / n
      push(
        cx + Math.cos(a) * r + (rand() - 0.5) * 0.0006,
        cy + Math.sin(a) * r + (rand() - 0.5) * 0.0006,
        color,
        alpha,
        size
      )
    }
  }
  const circle = (
    cx: number,
    cy: number,
    r: number,
    color: [number, number, number],
    alpha: number,
    size: number,
    spacing = 0.0095
  ) => arc(cx, cy, r, 0, Math.PI * 2, color, alpha, size, spacing)

  const rrect = (
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    r: number,
    color: [number, number, number],
    alpha: number,
    size: number,
    spacing = 0.0095
  ) => {
    line(x0 + r, y0, x1 - r, y0, color, alpha, size, spacing)
    arc(x1 - r, y0 + r, r, -Math.PI / 2, 0, color, alpha, size, spacing)
    line(x1, y0 + r, x1, y1 - r, color, alpha, size, spacing)
    arc(x1 - r, y1 - r, r, 0, Math.PI / 2, color, alpha, size, spacing)
    line(x1 - r, y1, x0 + r, y1, color, alpha, size, spacing)
    arc(x0 + r, y1 - r, r, Math.PI / 2, Math.PI, color, alpha, size, spacing)
    line(x0, y1 - r, x0, y0 + r, color, alpha, size, spacing)
    arc(x0 + r, y0 + r, r, Math.PI, Math.PI * 1.5, color, alpha, size, spacing)
  }
  const disc = (
    cx: number,
    cy: number,
    r: number,
    color: [number, number, number],
    alpha: number,
    size: number,
    count: number
  ) => {
    for (let i = 0; i < count; i++) {
      const a = rand() * Math.PI * 2
      const rr = Math.sqrt(rand()) * r
      push(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, color, alpha, size)
    }
  }
  const dust = (
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    count: number,
    color: [number, number, number],
    alpha: number,
    sizeMin: number,
    sizeMax: number
  ) => {
    for (let i = 0; i < count; i++) {
      push(
        x0 + rand() * (x1 - x0),
        y0 + rand() * (y1 - y0),
        color,
        alpha,
        sizeMin + rand() * (sizeMax - sizeMin)
      )
    }
  }
  const addText = (
    text: string,
    x: number,
    yTop: number,
    height: number,
    color: [number, number, number],
    alpha: number,
    size: number,
    step = 5,
    align: 'left' | 'center' | 'right' = 'left'
  ) => {
    const bitmap = getTextBitmap(text, height, step)
    if (!bitmap) return 0
    const left = align === 'center' ? x - bitmap.width / 2 : align === 'right' ? x - bitmap.width : x
    for (const point of bitmap.points) {
      push(left + point.x, yTop - point.y, color, alpha, size)
    }
    return bitmap.width
  }

  // 机身：矩形机身 + 圆角 + 细金属尘点
  rrect(BOOMBOX_BODY.minX, BOOMBOX_BODY.minY, BOOMBOX_BODY.maxX, BOOMBOX_BODY.maxY, BOOMBOX_BODY.radius, SILVER, 0.92, 0.0045, 0.0085)
  rrect(-0.825, -0.425, 0.825, 0.425, 0.022, DIM, 0.34, 0.0026, 0.011)
  dust(-0.8, -0.4, 0.8, 0.4, 620, SILVER, 0.15, 0.0012, 0.0021)
  line(-0.82, 0.405, 0.82, 0.405, DIM, 0.3, 0.0024, 0.012)
  line(-0.82, -0.405, 0.82, -0.405, DIM, 0.25, 0.0022, 0.012)

  // 顶部提手/卡扣（放在机身顶边上方，避免压住品牌铭牌）
  rrect(-0.74, 0.462, -0.53, 0.492, 0.012, SILVER, 0.52, 0.0032, 0.01)
  rrect(0.53, 0.462, 0.74, 0.492, 0.012, SILVER, 0.52, 0.0032, 0.01)
  line(-0.46, 0.45, 0.46, 0.45, DIM, 0.28, 0.0022, 0.014)

  // 左上品牌铭牌：JACKY / STEREO
  rrect(BOOMBOX_BRAND_PLATE.minX, BOOMBOX_BRAND_PLATE.minY, BOOMBOX_BRAND_PLATE.maxX, BOOMBOX_BRAND_PLATE.maxY, 0.01, GOLD, 0.32, 0.002, 0.012)
  addText('JACKY', -0.815, 0.444, 0.038, WARM, 0.9, 0.0024, 4)
  addText('STEREO', -0.815, 0.398, 0.014, SILVER, 0.56, 0.0018, 6)

  // 顶部中间的磁带计数器
  rrect(BOOMBOX_COUNTER.minX, BOOMBOX_COUNTER.minY, BOOMBOX_COUNTER.maxX, BOOMBOX_COUNTER.maxY, 0.008, DIM, 0.36, 0.0019, 0.011)
  addText('000', -0.31, 0.437, 0.024, WARM, 0.82, 0.0022, 5, 'center')

  // 右上角的 REC 指示灯
  circle(BOOMBOX_REC.cx, BOOMBOX_REC.cy, BOOMBOX_REC.r, RED, 0.82, 0.0022, 0.007)
  push(BOOMBOX_REC.cx, BOOMBOX_REC.cy, RED, 0.95, 0.0028)
  addText('REC', 0.755, 0.437, 0.012, RED, 0.75, 0.0017, 6, 'right')

  // 磁带窗：框比磁带贴图略大，里面的窗口尺寸按磁带比例
  const tape = BOOMBOX_TAPE
  const tx0 = tape.cx - tape.width / 2
  const tx1 = tape.cx + tape.width / 2
  const ty0 = tape.cy - tape.height / 2
  const ty1 = tape.cy + tape.height / 2
  rrect(tx0 - 0.028, ty0 - 0.028, tx1 + 0.028, ty1 + 0.028, 0.022, SILVER, 0.68, 0.0038, 0.0085)
  rrect(tx0 - 0.012, ty0 - 0.012, tx1 + 0.012, ty1 + 0.012, 0.012, DIM, 0.42, 0.0025, 0.011)
  dust(tx0 - 0.03, ty0 - 0.03, tx1 + 0.03, ty0 - 0.02, 30, SILVER, 0.18, 0.0012, 0.002)
  // 磁带舱下方的装饰线
  line(tx0 - 0.01, ty0 - 0.055, tx1 + 0.01, ty0 - 0.055, DIM, 0.32, 0.0023, 0.011)
  addText('TAPE', tape.cx, -0.138, 0.016, WARM, 0.62, 0.0018, 6, 'center')

  // 双 VU 表
  for (let vi = 0; vi < BOOMBOX_VUS.length; vi++) {
    const vu = BOOMBOX_VUS[vi]
    const x0 = vu.cx - vu.width / 2
    const x1 = vu.cx + vu.width / 2
    const y0 = vu.cy - vu.height / 2
    const y1 = vu.cy + vu.height / 2
    rrect(x0, y0, x1, y1, 0.01, SILVER, 0.78, 0.0042, 0.0085)
    rrect(x0 + 0.012, y0 + 0.012, x1 - 0.012, y1 - 0.012, 0.006, DIM, 0.45, 0.0025, 0.012)
    dust(x0 + 0.018, y0 + 0.018, x1 - 0.018, y1 - 0.018, 70, WARM, 0.12, 0.0011, 0.0018)

    const { pivotX, pivotY } = vuNeedleGeometry(vu)
    arc(
      pivotX,
      pivotY,
      vu.height * VU_TICK_OUTER_RATIO,
      Math.PI / 2 + VU_NEEDLE_SWEEP,
      Math.PI / 2 - VU_NEEDLE_SWEEP,
      WARM,
      0.26,
      0.0015,
      0.012
    )
    for (let i = 0; i < 21; i++) {
      const a = -VU_NEEDLE_SWEEP + (i / 20) * VU_NEEDLE_SWEEP * 2
      const r0 = vu.height * VU_TICK_INNER_RATIO
      const r1 = vu.height * VU_TICK_OUTER_RATIO
      line(
        pivotX + Math.sin(a) * r0,
        pivotY + Math.cos(a) * r0,
        pivotX + Math.sin(a) * r1,
        pivotY + Math.cos(a) * r1,
        i % 5 === 0 ? WARM : DIM,
        i % 5 === 0 ? 0.8 : 0.48,
        i % 5 === 0 ? 0.003 : 0.002,
        0.012
      )
    }
    line(x0 + 0.02, y0 + 0.016, x0 + 0.06, y0 + 0.016, DIM, 0.35, 0.0018, 0.01)
    addText('VU', x1 - 0.03, y0 + 0.03, 0.012, SILVER, 0.56, 0.0016, 6, 'right')

    // 左/右声道标记
    const lx = x0 + 0.03
    const ly = y0 + 0.024
    addText(vi === 0 ? 'L' : 'R', lx, ly + 0.02, 0.02, WHITE, 0.75, 0.0021, 5)
  }

  // 大旋钮（右侧）
  const bigKnob = BOOMBOX_BIG_KNOB
  circle(bigKnob.cx, bigKnob.cy, bigKnob.r, SILVER, 0.68, 0.0036)
  circle(bigKnob.cx, bigKnob.cy, bigKnob.r * 0.82, DIM, 0.32, 0.0023)
  disc(bigKnob.cx, bigKnob.cy, bigKnob.r * 0.66, DARK, 0.3, 0.0017, 85)
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2
    const r0 = bigKnob.r * 1.05
    const r1 = bigKnob.r * 1.14
    line(
      bigKnob.cx + Math.cos(a) * r0,
      bigKnob.cy + Math.sin(a) * r0,
      bigKnob.cx + Math.cos(a) * r1,
      bigKnob.cy + Math.sin(a) * r1,
      DIM,
      0.36,
      0.0016,
      0.015
    )
  }
  line(bigKnob.cx, bigKnob.cy, bigKnob.cx - bigKnob.r * 0.62, bigKnob.cy + bigKnob.r * 0.34, WARM, 0.68, 0.0022, 0.011)
  circle(bigKnob.cx, bigKnob.cy, 0.032, DARK, 0.55, 0.002, 0.011)

  // 三个小旋钮
  for (const knob of BOOMBOX_SMALL_KNOBS) {
    const cx = knob.cx
    const cy = knob.cy
    const r = knob.r
    circle(cx, cy, r, SILVER, 0.62, 0.0031)
    circle(cx, cy, r * 0.7, DIM, 0.28, 0.002)
    disc(cx, cy, r * 0.52, DARK, 0.28, 0.0016, 22)
    const a = -Math.PI * 0.65
    line(cx, cy, cx + Math.cos(a) * r * 0.72, cy + Math.sin(a) * r * 0.72, WARM, 0.55, 0.002, 0.012)
  }
  addText('TONE', 0.27, -0.258, 0.014, SILVER, 0.5, 0.0017, 6, 'center')
  addText('LEVEL', 0.67, -0.36, 0.014, SILVER, 0.5, 0.0017, 6, 'center')

  // 运输键（左下五个小矩形）
  const keyTriangle = (cx: number, cy: number, dir: 1 | -1) => {
    const half = 0.012
    const height = 0.015
    const baseX = dir > 0 ? cx - half : cx + half
    const tipX = dir > 0 ? cx + half : cx - half
    line(baseX, cy - height, baseX, cy + height, AMBER, 0.58, 0.0018, 0.006)
    line(baseX, cy - height, tipX, cy, AMBER, 0.58, 0.0018, 0.006)
    line(baseX, cy + height, tipX, cy, AMBER, 0.58, 0.0018, 0.006)
  }
  const keyCenters = [-0.73, -0.59, -0.45, -0.31, -0.17]
  for (let ki = 0; ki < keyCenters.length; ki++) {
    const cx = keyCenters[ki]
    const cy = -0.255
    rrect(cx - 0.05, -0.285, cx + 0.05, -0.225, 0.01, SILVER, 0.52, 0.0028, 0.01)
    if (ki === 0) {
      line(cx - 0.027, cy - 0.015, cx - 0.027, cy + 0.015, AMBER, 0.58, 0.0018, 0.006)
      keyTriangle(cx - 0.008, cy, -1)
      keyTriangle(cx + 0.009, cy, -1)
    } else if (ki === 1) {
      keyTriangle(cx - 0.009, cy, -1)
      keyTriangle(cx + 0.008, cy, -1)
    } else if (ki === 2) {
      keyTriangle(cx, cy, 1)
    } else if (ki === 3) {
      keyTriangle(cx - 0.009, cy, 1)
      keyTriangle(cx + 0.008, cy, 1)
    } else {
      keyTriangle(cx - 0.008, cy, 1)
      keyTriangle(cx + 0.009, cy, 1)
      line(cx + 0.027, cy - 0.015, cx + 0.027, cy + 0.015, AMBER, 0.58, 0.0018, 0.006)
    }
  }

  // 左下两只小型监听喇叭
  for (const sx of [-0.66, -0.46]) {
    const sy = -0.35
    const sr = 0.052
    circle(sx, sy, sr, SILVER, 0.58, 0.0022, 0.009)
    circle(sx, sy, sr * 0.8, DIM, 0.34, 0.002, 0.008)
    circle(sx, sy, sr * 0.28, WARM, 0.48, 0.002, 0.006)
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2
      line(
        sx + Math.cos(a) * sr * 0.3,
        sy + Math.sin(a) * sr * 0.3,
        sx + Math.cos(a) * sr * 0.76,
        sy + Math.sin(a) * sr * 0.76,
        DIM,
        0.24,
        0.0015,
        0.007
      )
    }
  }

  // 中下部的三路小型推子
  const faderXs = [-0.09, -0.045, 0.0]
  for (let fi = 0; fi < faderXs.length; fi++) {
    const fx = faderXs[fi]
    const faderTop = -0.15
    const faderBottom = -0.37
    line(fx - 0.007, faderTop, fx - 0.007, faderBottom, DIM, 0.28, 0.0016, 0.009)
    line(fx + 0.007, faderTop, fx + 0.007, faderBottom, DIM, 0.28, 0.0016, 0.009)
    for (let k = 0; k < 5; k++) {
      line(fx - 0.011, faderTop - k * 0.05, fx + 0.011, faderTop - k * 0.05, DIM, 0.22, 0.0014, 0.007)
    }
    const capY = [-0.2, -0.27, -0.17][fi]
    rrect(fx - 0.013, capY - 0.009, fx + 0.013, capY + 0.009, 0.004, GOLD, 0.62, 0.002, 0.006)
    line(fx - 0.01, capY, fx + 0.01, capY, AMBER, 0.76, 0.002, 0.006)
    line(fx, capY - 0.007, fx, faderBottom + 0.02, AMBER, 0.28, 0.0018, 0.008)
  }
  addText('EQ', -0.045, -0.386, 0.011, SILVER, 0.46, 0.0015, 6, 'center')

  circle(BOOMBOX_JACK.cx, BOOMBOX_JACK.cy, BOOMBOX_JACK.r, SILVER, 0.55, 0.0026, 0.009)
  circle(BOOMBOX_JACK.cx, BOOMBOX_JACK.cy, 0.015, DIM, 0.35, 0.002, 0.008)
  disc(BOOMBOX_JACK.cx, BOOMBOX_JACK.cy, 0.009, DARK, 0.4, 0.0015, 16)

  // VU 表下方的指示灯
  for (const [lx, ly, color] of [
    [0.04, 0.19, AMBER],
    [0.08, 0.19, WHITE],
    [0.12, 0.19, AMBER],
    [0.16, 0.19, SILVER],
  ] as [number, number, [number, number, number]][]) {
    circle(lx, ly, 0.007, color, 0.75, 0.002, 0.007)
    push(lx, ly, color, 0.85, 0.0026)
  }

  // 右上/右下的小开关和刻度装饰
  for (const x of [0.035, 0.12, 0.205, 0.29]) {
    rrect(x - 0.018, 0.12, x + 0.018, 0.155, 0.006, GOLD, 0.48, 0.002, 0.01)
  }
  line(0.02, 0.085, 0.42, 0.085, DIM, 0.24, 0.002, 0.013)
  line(0.02, 0.07, 0.42, 0.07, DIM, 0.22, 0.0018, 0.014)
  for (let i = 0; i < 5; i++) {
    line(-0.08 + i * 0.055, -0.13, -0.08 + i * 0.055, -0.11, DIM, 0.28, 0.0018, 0.012)
  }

  // 四角螺丝
  for (const [sx, sy] of [
    [-0.82, 0.41],
    [0.82, 0.41],
    [-0.82, -0.41],
    [0.82, -0.41],
  ]) {
    circle(sx, sy, 0.011, WHITE, 0.55, 0.0026, 0.008)
  }

  // 汇聚动画的起点与闪烁参数
  return raw.map((p) => {
    const a = rand() * Math.PI * 2
    const r = 0.35 + rand() * 0.8
    return {
      ...p,
      sx: p.x + Math.cos(a) * r,
      sy: p.y + Math.sin(a) * r,
      arc: (rand() - 0.5) * 0.3,
      phase: rand() * Math.PI * 2,
      delay: rand() * 0.55,
      twinkle: 0.35 + rand() * 0.75,
    }
  })
}

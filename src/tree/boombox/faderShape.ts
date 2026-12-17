// 播放器右侧的粒子音量推子：竖向 DJ 推子造型，全部由粒子构成
export type FaderPoint = {
  x: number
  y: number
  color: [number, number, number]
  alpha: number
  size: number
}

export interface BuiltFader {
  body: FaderPoint[]
  fill: FaderPoint[]
  cap: FaderPoint[]
  capTravelMin: number
  capTravelMax: number
}

export const FADER_BOUNDS = { minX: -0.5, maxX: 0.5, minY: -1, maxY: 1 }

const SILVER: [number, number, number] = [0.83, 0.9, 1]
const DIM: [number, number, number] = [0.4, 0.55, 0.85]
const WHITE: [number, number, number] = [1, 1, 1]
const AMBER: [number, number, number] = [1, 0.68, 0.4]

export function buildFader(): BuiltFader {
  let seed = 90210
  const rand = () => {
    seed += 0x6d2b79f5
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }

  const push = (
    arr: FaderPoint[],
    x: number,
    y: number,
    color: [number, number, number],
    alpha: number,
    size: number
  ) => arr.push({ x, y, color, alpha, size })

  const line = (
    arr: FaderPoint[],
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    color: [number, number, number],
    alpha: number,
    size: number,
    spacing = 0.034
  ) => {
    const len = Math.hypot(x1 - x0, y1 - y0)
    const n = Math.max(2, Math.round(len / (spacing * 0.58)))
    for (let i = 0; i <= n; i++) {
      const t = i / n
      push(arr, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, color, alpha, size)
    }
  }

  const arc = (
    arr: FaderPoint[],
    cx: number,
    cy: number,
    r: number,
    a0: number,
    a1: number,
    color: [number, number, number],
    alpha: number,
    size: number,
    spacing = 0.034
  ) => {
    const len = Math.abs(a1 - a0) * r
    const n = Math.max(2, Math.round(len / (spacing * 0.58)))
    for (let i = 0; i <= n; i++) {
      const a = a0 + ((a1 - a0) * i) / n
      push(arr, cx + Math.cos(a) * r, cy + Math.sin(a) * r, color, alpha, size)
    }
  }

  const rrect = (
    arr: FaderPoint[],
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    r: number,
    color: [number, number, number],
    alpha: number,
    size: number,
    spacing = 0.034
  ) => {
    line(arr, x0 + r, y0, x1 - r, y0, color, alpha, size, spacing)
    arc(arr, x1 - r, y0 + r, r, -Math.PI / 2, 0, color, alpha, size, spacing)
    line(arr, x1, y0 + r, x1, y1 - r, color, alpha, size, spacing)
    arc(arr, x1 - r, y1 - r, r, 0, Math.PI / 2, color, alpha, size, spacing)
    line(arr, x1 - r, y1, x0 + r, y1, color, alpha, size, spacing)
    arc(arr, x0 + r, y1 - r, r, Math.PI / 2, Math.PI, color, alpha, size, spacing)
    line(arr, x0, y1 - r, x0, y0 + r, color, alpha, size, spacing)
    arc(arr, x0 + r, y0 + r, r, Math.PI, Math.PI * 1.5, color, alpha, size, spacing)
  }

  const dust = (
    arr: FaderPoint[],
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    count: number,
    color: [number, number, number],
    alpha: number,
    size: number
  ) => {
    for (let i = 0; i < count; i++) {
      push(
        arr,
        x0 + rand() * (x1 - x0),
        y0 + rand() * (y1 - y0),
        color,
        alpha * (0.55 + rand() * 0.45),
        size * (0.7 + rand() * 0.6)
      )
    }
  }

  const body: FaderPoint[] = []

  // 外壳
  rrect(body, -0.36, -0.96, 0.36, 0.96, 0.1, SILVER, 0.5, 0.024, 0.04)
  rrect(body, -0.32, -0.92, 0.32, 0.92, 0.08, DIM, 0.22, 0.02, 0.045)

  // 四角螺丝
  for (const sx of [-0.28, 0.28]) {
    for (const sy of [-0.88, 0.88]) {
      push(body, sx, sy, SILVER, 0.5, 0.028)
    }
  }

  // 顶部指示灯
  push(body, 0, 0.87, AMBER, 0.72, 0.032)

  // 刻度
  for (let i = 0; i < 11; i++) {
    const y = -0.82 + (i / 10) * 1.64
    const major = i % 5 === 0
    const inner = 0.13
    const outer = major ? 0.28 : 0.23
    line(body, -outer, y, -inner, y, major ? WHITE : SILVER, major ? 0.68 : 0.38, major ? 0.026 : 0.021, 0.032)
    line(body, inner, y, outer, y, major ? WHITE : SILVER, major ? 0.68 : 0.38, major ? 0.026 : 0.021, 0.032)
  }

  // 竖向滑槽
  line(body, -0.022, -0.82, -0.022, 0.82, SILVER, 0.5, 0.022, 0.032)
  line(body, 0.022, -0.82, 0.022, 0.82, SILVER, 0.5, 0.022, 0.032)

  // 金属面板尘粒
  dust(body, -0.3, -0.9, 0.3, 0.9, 130, SILVER, 0.12, 0.017)

  // 琥珀色音量填充（只绘制到推子帽位置）
  const fill: FaderPoint[] = []
  for (let y = -0.82; y <= 0.82; y += 0.036) {
    push(fill, 0, y, AMBER, 0.86, 0.027)
  }

  // 推子帽（相对 y=0）
  const cap: FaderPoint[] = []
  dust(cap, -0.24, -0.06, 0.24, 0.06, 90, SILVER, 0.26, 0.018)
  rrect(cap, -0.26, -0.08, 0.26, 0.08, 0.035, WHITE, 0.9, 0.027, 0.028)
  line(cap, -0.22, 0.066, 0.22, 0.066, WHITE, 0.75, 0.024, 0.03)
  line(cap, -0.21, 0, 0.21, 0, AMBER, 0.94, 0.029, 0.027)

  return { body, fill, cap, capTravelMin: -0.74, capTravelMax: 0.74 }
}

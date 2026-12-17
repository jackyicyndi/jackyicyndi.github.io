// 播放器界面的 5 个光粒子实体按键：上一首 / ⏪15 / 播放暂停 / ⏩15 / 下一首
// 局部坐标系：x 右为正、y 上为正，总宽 1.0，高 0.17

export type KeyPoint = {
  x: number
  y: number
  color: [number, number, number]
  alpha: number
  size: number
}

export type BuiltKey = {
  cx: number
  body: KeyPoint[]
  symbols: KeyPoint[]
  playSymbols?: KeyPoint[]
  pauseSymbols?: KeyPoint[]
}

export const KEYS_BOUNDS = { minX: -0.5, maxX: 0.5, minY: -0.085, maxY: 0.085 }
export const KEY_CENTERS = [-0.4, -0.2, 0, 0.2, 0.4]

const SILVER: [number, number, number] = [0.83, 0.9, 1]
const DIM: [number, number, number] = [0.4, 0.55, 0.85]
const WHITE: [number, number, number] = [1, 1, 1]
const AMBER: [number, number, number] = [1, 0.68, 0.4]

const DIGIT_SEGMENTS: Record<string, string[]> = {
  '0': ['a', 'b', 'c', 'd', 'e', 'f'],
  '1': ['b', 'c'],
  '5': ['a', 'f', 'g', 'c', 'd'],
  '6': ['a', 'f', 'g', 'e', 'c', 'd'],
}

export function buildKeys(): BuiltKey[] {
  let seed = 424242
  const rand = () => {
    seed += 0x6d2b79f5
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }

  const push = (
    arr: KeyPoint[],
    x: number,
    y: number,
    color: [number, number, number],
    alpha: number,
    size: number
  ) => arr.push({ x, y, color, alpha, size })

  const line = (
    arr: KeyPoint[],
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    color: [number, number, number],
    alpha: number,
    size: number,
    spacing = 0.006
  ) => {
    const len = Math.hypot(x1 - x0, y1 - y0)
    const n = Math.max(2, Math.round(len / (spacing * 0.58)))
    for (let i = 0; i <= n; i++) {
      const t = i / n
      push(arr, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, color, alpha, size)
    }
  }

  const arc = (
    arr: KeyPoint[],
    cx: number,
    cy: number,
    r: number,
    a0: number,
    a1: number,
    color: [number, number, number],
    alpha: number,
    size: number,
    spacing = 0.0065
  ) => {
    const len = Math.abs(a1 - a0) * r
    const n = Math.max(2, Math.round(len / (spacing * 0.58)))
    for (let i = 0; i <= n; i++) {
      const a = a0 + ((a1 - a0) * i) / n
      push(arr, cx + Math.cos(a) * r, cy + Math.sin(a) * r, color, alpha, size)
    }
  }

  const rrect = (
    arr: KeyPoint[],
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    r: number,
    color: [number, number, number],
    alpha: number,
    size: number,
    spacing = 0.007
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
    arr: KeyPoint[],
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
        arr,
        x0 + rand() * (x1 - x0),
        y0 + rand() * (y1 - y0),
        color,
        alpha,
        sizeMin + rand() * (sizeMax - sizeMin)
      )
    }
  }

  const fillTriangle = (
    arr: KeyPoint[],
    ax: number,
    ay: number,
    bx: number,
    by: number,
    cx: number,
    cy: number,
    color: [number, number, number],
    alpha: number,
    size: number,
    step = 0.0028
  ) => {
    const minX = Math.min(ax, bx, cx)
    const maxX = Math.max(ax, bx, cx)
    const minY = Math.min(ay, by, cy)
    const maxY = Math.max(ay, by, cy)
    const area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay)
    if (Math.abs(area) < 1e-9) return
    for (let y = minY; y <= maxY; y += step) {
      for (let x = minX; x <= maxX; x += step) {
        const w0 = ((bx - x) * (cy - y) - (cx - x) * (by - y)) / area
        const w1 = ((cx - x) * (ay - y) - (ax - x) * (cy - y)) / area
        const w2 = 1 - w0 - w1
        if (w0 >= 0 && w1 >= 0 && w2 >= 0) {
          push(arr, x, y, color, alpha, size)
        }
      }
    }
  }

  const fillRect = (
    arr: KeyPoint[],
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    color: [number, number, number],
    alpha: number,
    size: number,
    step = 0.0026
  ) => {
    for (let y = y0; y <= y1; y += step) {
      for (let x = x0; x <= x1; x += step) {
        push(arr, x, y, color, alpha, size)
      }
    }
  }

  const prevIcon = (arr: KeyPoint[], cx: number, cy: number) => {
    fillRect(arr, cx - 0.024, cy - 0.018, cx - 0.018, cy + 0.018, AMBER, 0.92, 0.0024, 0.0022)
    fillTriangle(arr, cx - 0.016, cy, cx + 0.002, cy + 0.018, cx + 0.002, cy - 0.018, AMBER, 0.92, 0.0028)
    fillTriangle(arr, cx + 0.006, cy, cx + 0.024, cy + 0.018, cx + 0.024, cy - 0.018, AMBER, 0.92, 0.0028)
  }

  const nextIcon = (arr: KeyPoint[], cx: number, cy: number) => {
    fillTriangle(arr, cx + 0.016, cy, cx - 0.002, cy + 0.018, cx - 0.002, cy - 0.018, AMBER, 0.92, 0.0028)
    fillTriangle(arr, cx - 0.006, cy, cx - 0.024, cy + 0.018, cx - 0.024, cy - 0.018, AMBER, 0.92, 0.0028)
    fillRect(arr, cx + 0.018, cy - 0.018, cx + 0.024, cy + 0.018, AMBER, 0.92, 0.0024, 0.0022)
  }

  const skipIcon = (arr: KeyPoint[], cx: number, cy: number, dir: 'left' | 'right') => {    const h = 0.017
    if (dir === 'left') {
      fillTriangle(arr, cx - 0.027, cy, cx + 0.001, cy + h, cx + 0.001, cy - h, AMBER, 0.92, 0.0032)
      fillTriangle(arr, cx - 0.001, cy, cx + 0.027, cy + h, cx + 0.027, cy - h, AMBER, 0.92, 0.0032)
    } else {
      fillTriangle(arr, cx + 0.027, cy, cx - 0.001, cy + h, cx - 0.001, cy - h, AMBER, 0.92, 0.0032)
      fillTriangle(arr, cx + 0.001, cy, cx - 0.027, cy + h, cx - 0.027, cy - h, AMBER, 0.92, 0.0032)
    }
  }

  const digit = (arr: KeyPoint[], ch: string, x: number, y: number, h: number) => {
    const segs = DIGIT_SEGMENTS[ch]
    if (!segs) return
    const w = h * 0.55
    const hw = w / 2
    const hh = h / 2
    const pos: Record<string, [number, number, number, number]> = {
      a: [-hw, hh, hw, hh],
      g: [-hw, 0, hw, 0],
      d: [-hw, -hh, hw, -hh],
      f: [-hw, hh, -hw, 0],
      e: [-hw, 0, -hw, -hh],
      b: [hw, hh, hw, 0],
      c: [hw, 0, hw, -hh],
    }
    for (const s of segs) {
      const [x0, y0, x1, y1] = pos[s]
      line(arr, x + x0, y + y0, x + x1, y + y1, AMBER, 0.92, 0.0028, 0.0038)
    }
  }

  const digits = (arr: KeyPoint[], text: string, cx: number, cy: number, h = 0.03) => {
    const w = h * 0.55
    const gap = h * 0.38
    const total = text.length * w + (text.length - 1) * gap
    for (let i = 0; i < text.length; i++) {
      digit(arr, text[i], cx - total / 2 + w / 2 + i * (w + gap), cy, h)
    }
  }

  return KEY_CENTERS.map((cx, i) => {
    const body: KeyPoint[] = []
    // 键帽顶面、倒角内框、底部厚度线、顶部高光、微光填充
    rrect(body, cx - 0.075, -0.056, cx + 0.075, 0.064, 0.018, SILVER, 0.9, 0.0045, 0.0065)
    rrect(body, cx - 0.064, -0.045, cx + 0.064, 0.053, 0.014, DIM, 0.42, 0.003, 0.01)
    line(body, cx - 0.068, -0.062, cx + 0.068, -0.062, SILVER, 0.55, 0.0035, 0.009)
    line(body, cx - 0.066, -0.067, cx + 0.066, -0.067, DIM, 0.28, 0.0028, 0.011)
    line(body, cx - 0.048, 0.055, cx + 0.048, 0.055, WHITE, 0.68, 0.003, 0.009)
    dust(body, cx - 0.065, -0.05, cx + 0.065, 0.055, 340, SILVER, 0.17, 0.0018, 0.0036)
    // 左上角高光
    dust(body, cx - 0.058, 0.036, cx - 0.02, 0.05, 7, WHITE, 0.4, 0.002, 0.003)

    const symbols: KeyPoint[] = []
    let playSymbols: KeyPoint[] | undefined
    let pauseSymbols: KeyPoint[] | undefined

    if (i === 0) {
      prevIcon(symbols, cx, 0.004)
    } else if (i === 1) {
      skipIcon(symbols, cx, 0.022, 'left')
      digits(symbols, '15', cx, -0.031)
    } else if (i === 2) {
      playSymbols = []
      fillTriangle(playSymbols, cx - 0.019, 0.026, cx - 0.019, -0.026, cx + 0.021, 0, AMBER, 0.95, 0.0034)
      pauseSymbols = []
      line(pauseSymbols, cx - 0.016, 0.026, cx - 0.007, 0.026, AMBER, 0.95, 0.0034, 0.0038)
      line(pauseSymbols, cx - 0.016, 0.026, cx - 0.016, -0.026, AMBER, 0.95, 0.0034, 0.0038)
      line(pauseSymbols, cx - 0.016, -0.026, cx - 0.007, -0.026, AMBER, 0.95, 0.0034, 0.0038)
      line(pauseSymbols, cx - 0.007, 0.026, cx - 0.007, -0.026, AMBER, 0.95, 0.0034, 0.0038)
      line(pauseSymbols, cx + 0.007, 0.026, cx + 0.016, 0.026, AMBER, 0.95, 0.0034, 0.0038)
      line(pauseSymbols, cx + 0.007, 0.026, cx + 0.007, -0.026, AMBER, 0.95, 0.0034, 0.0038)
      line(pauseSymbols, cx + 0.007, -0.026, cx + 0.016, -0.026, AMBER, 0.95, 0.0034, 0.0038)
      line(pauseSymbols, cx + 0.016, 0.026, cx + 0.016, -0.026, AMBER, 0.95, 0.0034, 0.0038)
    } else if (i === 3) {
      skipIcon(symbols, cx, 0.022, 'right')
      digits(symbols, '15', cx, -0.031)
    } else {
      nextIcon(symbols, cx, 0.004)
    }

    return { cx, body, symbols, playSymbols, pauseSymbols }
  })
}

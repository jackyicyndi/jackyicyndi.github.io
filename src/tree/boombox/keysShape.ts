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
const WHITE: [number, number, number] = [1, 1, 1]
const AMBER: [number, number, number] = [1, 0.68, 0.4]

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
    spacing = 0.0052
  ) => {
    const len = Math.hypot(x1 - x0, y1 - y0)
    const n = Math.max(2, Math.round(len / (spacing * 0.58)))
    for (let i = 0; i <= n; i++) {
      const t = i / n
      push(arr, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, color, alpha, size)
    }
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
    step = 0.0025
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
    step = 0.0023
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

  return KEY_CENTERS.map((cx, i) => {
    const body: KeyPoint[] = []
    // 按钮不再画边框，只保留细腻的微光粒子和图标
    dust(body, cx - 0.065, -0.05, cx + 0.065, 0.055, 400, SILVER, 0.17, 0.0018, 0.0036)
    // 左上角高光
    dust(body, cx - 0.058, 0.036, cx - 0.02, 0.05, 7, WHITE, 0.4, 0.002, 0.003)

    const symbols: KeyPoint[] = []
    let playSymbols: KeyPoint[] | undefined
    let pauseSymbols: KeyPoint[] | undefined

    if (i === 0) {
      prevIcon(symbols, cx, 0.004)
    } else if (i === 1) {
      skipIcon(symbols, cx, 0.003, 'left')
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
      skipIcon(symbols, cx, 0.003, 'right')
    } else {
      nextIcon(symbols, cx, 0.004)
    }

    return { cx, body, symbols, playSymbols, pauseSymbols }
  })
}

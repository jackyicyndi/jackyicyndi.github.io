// 图一造型的银色双喇叭收录机（Boombox），用光粒子的目标点阵描述
// 局部坐标系：x 右为正、y 上为正，宽度约 1.0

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

export const BOOMBOX_BOUNDS = { minX: -0.56, maxX: 0.56, minY: -0.36, maxY: 0.52 }
// 播放时专辑封面画在中间磁带仓的位置（正方形）
export const BOOMBOX_ALBUM = { cx: 0, cy: -0.0525, half: 0.1 }

// 粒子画法参数（树页、播放器页、转场共用，保证交接时画面一致）
export const BOOMBOX_ALPHA_SCALE = 0.7
export const BOOMBOX_RADIUS_SCALE = 0.68
export const BOOMBOX_GLOW_SCALE = 3.4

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
const RED: [number, number, number] = [1, 0.36, 0.3]

type RawPoint = {
  x: number
  y: number
  color: [number, number, number]
  alpha: number
  size: number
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
  const push = (x: number, y: number, color: [number, number, number], alpha: number, size: number) => {
    raw.push({ x, y, color, alpha, size })
  }
  const jitter = (v: number) => v + (rand() - 0.5) * 0.003

  const line = (
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    color: [number, number, number],
    alpha: number,
    size: number,
    spacing = 0.013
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
    spacing = 0.013
  ) => {
    const len = Math.abs(a1 - a0) * r
    const n = Math.max(2, Math.round(len / (spacing * 0.6)))
    for (let i = 0; i <= n; i++) {
      const a = a0 + ((a1 - a0) * i) / n
      push(
        cx + Math.cos(a) * r + (rand() - 0.5) * 0.002,
        cy + Math.sin(a) * r + (rand() - 0.5) * 0.002,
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
    spacing = 0.013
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
    spacing = 0.013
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
      push(x0 + rand() * (x1 - x0), y0 + rand() * (y1 - y0), color, alpha, sizeMin + rand() * (sizeMax - sizeMin))
    }
  }

  // 机身
  rrect(-0.47, -0.3, 0.47, 0.24, 0.035, SILVER, 0.85, 0.008, 0.014)
  rrect(-0.455, -0.285, 0.455, 0.225, 0.03, DIM, 0.28, 0.0045, 0.022)
  dust(-0.43, -0.285, 0.43, 0.225, 640, SILVER, 0.14, 0.0025, 0.005)
  line(-0.44, 0.1, 0.44, 0.1, DIM, 0.22, 0.0038, 0.022)
  line(-0.44, -0.19, 0.44, -0.19, DIM, 0.22, 0.0038, 0.022)

  // 提手
  line(-0.3, 0.24, -0.3, 0.375, SILVER, 0.9, 0.008, 0.013)
  line(0.3, 0.24, 0.3, 0.375, SILVER, 0.9, 0.008, 0.013)
  line(-0.3, 0.375, 0.3, 0.375, SILVER, 0.9, 0.008, 0.013)
  line(-0.26, 0.335, 0.26, 0.335, WHITE, 0.55, 0.005, 0.015)
  line(-0.3, 0.355, 0.3, 0.355, DIM, 0.28, 0.004, 0.02)

  // 天线
  line(0.4, 0.24, 0.51, 0.47, SILVER, 0.8, 0.0055, 0.015)
  circle(0.51, 0.47, 0.012, WHITE, 0.7, 0.0045, 0.01)

  // 顶部旋钮
  for (const cx of [-0.405, -0.345]) {
    circle(cx, 0.165, 0.028, SILVER, 0.75, 0.0055, 0.011)
    disc(cx, 0.165, 0.022, DARK, 0.35, 0.004, 22)
  }
  circle(0.365, 0.165, 0.032, SILVER, 0.75, 0.0055, 0.011)
  disc(0.365, 0.165, 0.026, DARK, 0.35, 0.004, 26)

  // 横向刻度盘
  rrect(-0.22, 0.1, 0.22, 0.19, 0.012, SILVER, 0.55, 0.0045, 0.02)
  line(-0.205, 0.15, 0.205, 0.15, RED, 0.75, 0.0045, 0.012)
  for (let x = -0.195; x <= 0.196; x += 0.03) {
    line(x, 0.105, x, 0.118, DIM, 0.35, 0.0032, 0.008)
  }

  // 顶部一排按键
  for (let i = 0; i < 5; i++) {
    const cx = -0.18 + i * 0.09
    rrect(cx - 0.032, 0.203, cx + 0.032, 0.229, 0.006, SILVER, 0.65, 0.0042, 0.012)
    if (i === 2) disc(cx, 0.216, 0.02, RED, 0.3, 0.003, 8)
  }

  // 左右两个大喇叭
  for (const cx of [-0.29, 0.29]) {
    circle(cx, -0.075, 0.165, SILVER, 0.85, 0.008, 0.015)
    circle(cx, -0.075, 0.142, DIM, 0.4, 0.004, 0.02)
    disc(cx, -0.075, 0.126, DARK, 0.45, 0.0038, 280)
    disc(cx, -0.075, 0.12, SILVER, 0.22, 0.0025, 60)
    circle(cx, -0.075, 0.03, SILVER, 0.8, 0.006, 0.012)
    disc(cx, -0.075, 0.022, WHITE, 0.55, 0.004, 12)
  }

  // 中间磁带仓
  rrect(-0.115, -0.19, 0.115, 0.085, 0.016, SILVER, 0.8, 0.007, 0.014)
  rrect(-0.1, -0.175, 0.1, 0.07, 0.012, DIM, 0.35, 0.004, 0.02)
  circle(-0.045, 0.005, 0.022, SILVER, 0.6, 0.005, 0.012)
  circle(0.045, 0.005, 0.022, SILVER, 0.6, 0.005, 0.012)
  line(-0.07, -0.14, 0.07, -0.14, DIM, 0.35, 0.0035, 0.015)

  // 底部标签条
  rrect(-0.13, -0.285, 0.13, -0.215, 0.01, GOLD, 0.55, 0.0045, 0.015)
  for (let x = -0.105; x <= 0.106; x += 0.021) {
    line(x, -0.26, x, -0.235, DIM, 0.4, 0.003, 0.01)
  }

  // 四角螺丝
  for (const [sx, sy] of [
    [-0.435, 0.215],
    [0.435, 0.215],
    [-0.435, -0.27],
    [0.435, -0.27],
  ]) {
    circle(sx, sy, 0.009, WHITE, 0.7, 0.004, 0.009)
  }

  // 机身上的零星光点
  for (let i = 0; i < 30; i++) {
    push(-0.44 + rand() * 0.88, -0.28 + rand() * 0.5, WHITE, 0.5, 0.003 + rand() * 0.003)
  }

  // 汇聚动画的起点（散开位置）与闪烁参数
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

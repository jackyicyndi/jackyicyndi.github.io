import { useEffect, useRef } from 'react'

type Props = {
  progress: number
}

const SILVER: [number, number, number] = [0.83, 0.9, 1]
const WHITE: [number, number, number] = [1, 1, 1]
const AMBER: [number, number, number] = [1, 0.68, 0.4]

const clamp01 = (value: number) => (value < 0 ? 0 : value > 1 ? 1 : value)

function seededRand(i: number, salt: number) {
  const v = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453
  return v - Math.floor(v)
}

const DUST = Array.from({ length: 30 }, (_, i) => ({
  u: seededRand(i, 2.1),
  v: (seededRand(i, 5.7) - 0.5) * 1.1,
  size: 0.45 + seededRand(i, 8.3) * 0.5,
  alpha: 0.14 + seededRand(i, 4.4) * 0.34,
  phase: seededRand(i, 6.2) * Math.PI * 2,
  speed: 0.4 + seededRand(i, 9.1) * 0.4,
  color: seededRand(i, 3.3) > 0.68 ? AMBER : SILVER,
}))

// 进度条：横向粒子轨道 + 琥珀色已播放段 + 发光粒子拖拽头
export default function ParticleProgress({ progress }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const progressRef = useRef(progress)
  progressRef.current = progress

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    let W = 1
    let H = 1
    let raf = 0
    let disposed = false

    const sprites = new Map<string, HTMLCanvasElement>()
    const spriteFor = (color: [number, number, number]) => {
      const key = color.join(',')
      let sp = sprites.get(key)
      if (!sp) {
        sp = document.createElement('canvas')
        sp.width = 64
        sp.height = 64
        const c = sp.getContext('2d')!
        const g = c.createRadialGradient(32, 32, 0, 32, 32, 32)
        const r = Math.min(255, Math.round(color[0] * 255))
        const gr = Math.min(255, Math.round(color[1] * 255))
        const b = Math.min(255, Math.round(color[2] * 255))
        g.addColorStop(0, `rgba(${r}, ${gr}, ${b}, 1)`)
        g.addColorStop(0.22, `rgba(${r}, ${gr}, ${b}, 0.85)`)
        g.addColorStop(0.55, `rgba(${r}, ${gr}, ${b}, 0.28)`)
        g.addColorStop(1, `rgba(${r}, ${gr}, ${b}, 0)`)
        c.fillStyle = g
        c.fillRect(0, 0, 64, 64)
        sprites.set(key, sp)
      }
      return sp
    }

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      W = Math.max(1, rect.width)
      H = Math.max(1, rect.height)
      canvas.width = Math.round(W * dpr)
      canvas.height = Math.round(H * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(canvas)

    const draw = (now: number) => {
      if (disposed) return
      ctx.clearRect(0, 0, W, H)
      const tsec = now / 1000
      const p = clamp01(progressRef.current)
      const pad = Math.max(5, H * 0.34)
      const usable = Math.max(1, W - pad * 2)
      const centerY = H * 0.5
      const headX = pad + p * usable

      const drawDot = (
        x: number,
        y: number,
        color: [number, number, number],
        alpha: number,
        size: number
      ) => {
        const sp = spriteFor(color)
        const s = Math.max(2, size * 3.1)
        ctx.globalAlpha = Math.min(1, alpha)
        ctx.drawImage(sp, x - s, y - s, s * 2, s * 2)
      }

      ctx.globalCompositeOperation = 'lighter'

      // 轨道粒子
      const count = Math.max(16, Math.round(usable / 5.2))
      for (let i = 0; i <= count; i++) {
        const t = i / count
        const x = pad + t * usable
        const y = centerY + Math.sin(i * 1.9 + t * 9.0) * 0.55
        const twinkle = 0.94 + 0.06 * Math.sin(tsec * 0.55 + t * 37.1 + i * 1.3)
        drawDot(x, y, SILVER, 0.32 * twinkle, 0.78 + (i % 3) * 0.12)
        if (x <= headX) {
          drawDot(x, y, AMBER, 0.84 * twinkle, 1.0 + (i % 2) * 0.18)
        }
      }

      // 轨道周围的细尘粒子
      for (const d of DUST) {
        const x = pad + d.u * usable
        const twinkle = 0.55 + 0.45 * Math.sin(tsec * d.speed + d.phase)
        const y = centerY + d.v * H * 0.42
        drawDot(x, y, d.color, d.alpha * twinkle, d.size)
      }

      // 发光拖拽头：白色竖向握柄 + 琥珀侧光
      const half = H * 0.36
      for (let i = -2; i <= 2; i++) {
        const yy = centerY + (i / 2) * half
        drawDot(headX, yy, WHITE, 0.82, 0.95)
        drawDot(headX - 2.1, centerY + ((i / 2) * half) * 0.78, AMBER, 0.5, 0.78)
        drawDot(headX + 2.1, centerY + ((i / 2) * half) * 0.78, AMBER, 0.5, 0.78)
      }
      drawDot(headX, centerY, WHITE, 0.9, Math.max(1.55, H * 0.075))

      ctx.globalAlpha = 1
      ctx.globalCompositeOperation = 'source-over'
      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)

    return () => {
      disposed = true
      cancelAnimationFrame(raf)
      ro.disconnect()
    }
  }, [])

  return <canvas ref={canvasRef} className="player-progress-particles" aria-hidden="true" />
}

import { useEffect, useMemo, useRef } from 'react'
import {
  BOOMBOX_ALBUM,
  BOOMBOX_ALPHA_SCALE,
  BOOMBOX_BOUNDS,
  BOOMBOX_GLOW_SCALE,
  BOOMBOX_RADIUS_SCALE,
  boomboxSparkle,
  buildBoomboxPoints,
} from './shape'

type Props = {
  className?: string
  getProgress?: () => number
  albumCover?: string | null
  highlight?: boolean
  paused?: boolean
  intensity?: number
  value?: number
}

const NEEDLE_COLOR: [number, number, number] = [1, 0.62, 0.32]

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)
const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rr = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + rr, y)
  ctx.arcTo(x + w, y, x + w, y + h, rr)
  ctx.arcTo(x + w, y + h, x, y + h, rr)
  ctx.arcTo(x, y + h, x, y, rr)
  ctx.arcTo(x, y, x + w, y, rr)
  ctx.closePath()
}

// 用光粒子画图一那台银色双喇叭收录机；和树的开场共用一条时间轴（通过 getProgress 传入 0..1）
export default function ParticleBoombox({
  className,
  getProgress,
  albumCover,
  highlight,
  paused,
  intensity,
  value,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const points = useMemo(() => buildBoomboxPoints(), [])
  const progressRef = useRef(getProgress)
  progressRef.current = getProgress
  const highlightRef = useRef(!!highlight)
  highlightRef.current = !!highlight
  const pausedRef = useRef(!!paused)
  pausedRef.current = !!paused
  const intensityRef = useRef(intensity ?? 1)
  intensityRef.current = intensity ?? 1
  const valueRef = useRef(value ?? 0)
  valueRef.current = value ?? 0
  const coverRef = useRef<HTMLImageElement | null>(null)

  useEffect(() => {
    if (!albumCover) {
      coverRef.current = null
      return
    }
    const img = new Image()
    img.decoding = 'async'
    img.onload = () => {
      coverRef.current = img
    }
    img.onerror = () => {
      coverRef.current = null
    }
    img.src = albumCover
    return () => {
      img.onload = null
      img.onerror = null
    }
  }, [albumCover])

  useEffect(() => {
    const canvas = canvasRef.current
    const parent = canvas?.parentElement
    if (!canvas || !parent) return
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
      const rect = parent.getBoundingClientRect()
      W = Math.max(1, rect.width)
      H = Math.max(1, rect.height)
      canvas.width = Math.round(W * dpr)
      canvas.height = Math.round(H * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(parent)

    const bounds = BOOMBOX_BOUNDS
    const bw = bounds.maxX - bounds.minX
    const bh = bounds.maxY - bounds.minY
    const centerX = (bounds.minX + bounds.maxX) / 2
    const centerY = (bounds.minY + bounds.maxY) / 2

    const draw = (time: number) => {
      if (disposed) return
      if (!pausedRef.current) {
        const p = clamp01(progressRef.current ? progressRef.current() : 1)
        const hl = highlightRef.current
        ctx.clearRect(0, 0, W, H)
        const pad = Math.min(W, H) * 0.03
        const scale = Math.min((W - pad * 2) / bw, (H - pad * 2) / bh)
        const cx = W / 2
        const cy = H / 2
        const mapX = (x: number) => cx + (x - centerX) * scale
        const mapY = (y: number) => cy - (y - centerY) * scale
        const tsec = time / 1000
        const breath = 0.97 + 0.03 * Math.sin(tsec * 0.55)

        ctx.globalCompositeOperation = 'lighter'
        for (const pt of points) {
          const start = pt.delay * 0.5
          const lp = smoothstep(start, start + 0.5, p)
          if (lp <= 0.001) continue
          const dx = pt.x - pt.sx
          const dy = pt.y - pt.sy
          const invLen = 1 / Math.max(0.0001, Math.hypot(dx, dy))
          const perp = Math.sin(Math.PI * lp) * pt.arc
          const tx = pt.sx + dx * lp - dy * invLen * perp
          const ty = pt.sy + dy * lp + dx * invLen * perp
          const X = mapX(tx)
          const Y = mapY(ty)
          const visibility = 0.5 + 0.5 * lp
          const twinkle = boomboxSparkle(tsec, pt.phase, pt.twinkle)
          const alpha =
            pt.alpha * visibility * twinkle * (hl ? 1.25 : 1) * BOOMBOX_ALPHA_SCALE * intensityRef.current
          const radius = pt.size * scale * (hl ? 1.12 : 1) * BOOMBOX_RADIUS_SCALE
          const sp = spriteFor(pt.color)
          const s = Math.max(2, radius * BOOMBOX_GLOW_SCALE)
          ctx.globalAlpha = Math.min(1, alpha)
          ctx.drawImage(sp, X - s, Y - s, s * 2, s * 2)
        }
        ctx.globalAlpha = 1

        // 刻度盘上的橙色指针：随播放进度左右移动
        const needleAlpha =
          smoothstep(0.75, 1, p) * BOOMBOX_ALPHA_SCALE * breath * (hl ? 1.25 : 1) * intensityRef.current
        if (needleAlpha > 0.01) {
          const v = Math.max(0, Math.min(1, valueRef.current))
          const nx = -0.2 + 0.4 * v
          const needleSprite = spriteFor(NEEDLE_COLOR)
          const needleRadius = 0.0065 * scale
          const ns = Math.max(2, needleRadius * BOOMBOX_GLOW_SCALE)
          ctx.globalAlpha = Math.min(1, needleAlpha)
          for (let i = 0; i <= 9; i++) {
            const ty = 0.1 + (0.092 * i) / 9
            const X = mapX(nx)
            const Y = mapY(ty)
            ctx.drawImage(needleSprite, X - ns, Y - ns, ns * 2, ns * 2)
          }
        }
        ctx.globalAlpha = 1

        // 播放时专辑封面显示在中间磁带仓；聚拢/散开时跟着粒子一起浮现/消散
        const coverAlpha = smoothstep(0.15, 0.85, p)
        const img = coverRef.current
        if (coverAlpha > 0.01 && img && img.complete && img.naturalWidth > 0) {
          const half = BOOMBOX_ALBUM.half
          const x0 = mapX(BOOMBOX_ALBUM.cx - half)
          const y0 = mapY(BOOMBOX_ALBUM.cy + half)
          const size = half * 2 * scale
          ctx.globalCompositeOperation = 'source-over'
          ctx.save()
          roundRectPath(ctx, x0, y0, size, size, size * 0.035)
          ctx.clip()
          ctx.globalAlpha = 0.97 * coverAlpha
          ctx.drawImage(img, x0, y0, size, size)
          ctx.restore()
          ctx.globalCompositeOperation = 'lighter'
          ctx.strokeStyle = `rgba(140, 180, 255, ${0.55 * coverAlpha})`
          ctx.lineWidth = Math.max(1, scale * 0.0045)
          roundRectPath(ctx, x0, y0, size, size, size * 0.035)
          ctx.stroke()
          ctx.globalCompositeOperation = 'source-over'
        }
        ctx.globalCompositeOperation = 'source-over'
      }
      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)

    return () => {
      disposed = true
      cancelAnimationFrame(raf)
      ro.disconnect()
    }
  }, [points])

  return <canvas ref={canvasRef} className={className} />
}

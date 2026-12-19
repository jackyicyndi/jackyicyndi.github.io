import { useEffect, useMemo, useRef } from 'react'
import type { RefObject } from 'react'
import { getEffectDpr } from '../../lib/deviceProfile'
import {
  BOOMBOX_ALPHA_SCALE,
  BOOMBOX_BOUNDS,
  BOOMBOX_GLOW_SCALE,
  BOOMBOX_RADIUS_SCALE,
  boomboxSparkle,
  buildBoomboxPoints,
} from './shape'

type Props = {
  anchorRef: RefObject<HTMLElement>
  getProgress: () => number
  highlight?: boolean
  paused?: boolean
  intensity?: number
  ambientOnly?: boolean
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)
const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}

function seededRand(i: number, salt: number) {
  const v = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453
  return v - Math.floor(v)
}

// 树页的播放器：一整块铺满全屏的粒子层。
// 收录机点阵从满屏散开位置汇聚成形，同时屏幕各处都有属于播放器的星点粒子在呼吸闪烁。
export default function TreePlayerField({
  anchorRef,
  getProgress,
  highlight,
  paused,
  intensity = 1.45,
  ambientOnly = false,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const points = useMemo(() => buildBoomboxPoints(), [])
  const scatter = useMemo(
    () =>
      points.map((_, i) => ({
        u: 0.02 + seededRand(i, 1.7) * 0.96,
        v: 0.02 + seededRand(i, 4.3) * 0.96,
      })),
    [points]
  )
  const progressRef = useRef(getProgress)
  progressRef.current = getProgress
  const highlightRef = useRef(!!highlight)
  highlightRef.current = !!highlight
  const pausedRef = useRef(!!paused)
  pausedRef.current = !!paused
  const ambientOnlyRef = useRef(!!ambientOnly)
  ambientOnlyRef.current = !!ambientOnly

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = getEffectDpr()
    let W = 1
    let H = 1
    let raf = 0
    let disposed = false

    const resize = () => {
      W = Math.max(1, window.innerWidth)
      H = Math.max(1, window.innerHeight)
      canvas.width = Math.round(W * dpr)
      canvas.height = Math.round(H * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)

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
        g.addColorStop(0.16, `rgba(${r}, ${gr}, ${b}, 0.95)`)
        g.addColorStop(0.42, `rgba(${r}, ${gr}, ${b}, 0.38)`)
        g.addColorStop(0.72, `rgba(${r}, ${gr}, ${b}, 0.08)`)
        g.addColorStop(1, `rgba(${r}, ${gr}, ${b}, 0)`)
        c.fillStyle = g
        c.fillRect(0, 0, 64, 64)
        sprites.set(key, sp)
      }
      return sp
    }

    const draw = () => {
      if (disposed) return
      if (!pausedRef.current) {
        const p = clamp01(progressRef.current ? progressRef.current() : 1)
        const tsec = performance.now() / 1000
        const hl = highlightRef.current

        ctx.clearRect(0, 0, W, H)
        ctx.globalCompositeOperation = 'lighter'

        // 属于播放器的满屏星点：慢慢呼吸闪烁
        // 收录机点阵：开场时从满屏散开位置汇聚到左侧收录机
        const anchor = anchorRef.current
        if (!ambientOnlyRef.current && anchor) {
          const rect = anchor.getBoundingClientRect()
          if (rect.width > 0 && rect.height > 0) {
            const bounds = BOOMBOX_BOUNDS
            const bw = bounds.maxX - bounds.minX
            const bh = bounds.maxY - bounds.minY
            const pad = Math.min(rect.width, rect.height) * 0.03
            const scale = Math.min((rect.width - pad * 2) / bw, (rect.height - pad * 2) / bh)
            const cx = rect.x + rect.width / 2
            const cy = rect.y + rect.height / 2
            const centerX = (bounds.minX + bounds.maxX) / 2
            const centerY = (bounds.minY + bounds.maxY) / 2
            const mapX = (v: number) => cx + (v - centerX) * scale
            const mapY = (v: number) => cy - (v - centerY) * scale

            for (let i = 0; i < points.length; i++) {
              const pt = points[i]
              const lp = smoothstep(pt.delay * 0.5, pt.delay * 0.5 + 0.5, p)
              if (lp <= 0.001) continue
              const startX = scatter[i].u * W
              const startY = scatter[i].v * H
              const X = startX + (mapX(pt.x) - startX) * lp
              const Y = startY + (mapY(pt.y) - startY) * lp
              const visibility = 0.5 + 0.5 * lp
              const alpha =
                pt.alpha *
                visibility *
                boomboxSparkle(tsec, pt.phase, pt.twinkle) *
                (hl ? 1.25 : 1) *
                BOOMBOX_ALPHA_SCALE *
                intensity
              const radius = pt.size * scale * (hl ? 1.12 : 1) * BOOMBOX_RADIUS_SCALE
              const sp = spriteFor(pt.color)
              const s = Math.max(1, radius * BOOMBOX_GLOW_SCALE)
              ctx.globalAlpha = Math.min(1, alpha)
              ctx.drawImage(sp, X - s, Y - s, s * 2, s * 2)
            }
          }
        }

        ctx.globalAlpha = 1
        ctx.globalCompositeOperation = 'source-over'
      }
      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)

    return () => {
      disposed = true
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [points, scatter, anchorRef, intensity])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        width: '100vw',
        height: '100vh',
        zIndex: 5,
        pointerEvents: 'none',
      }}
    />
  )
}

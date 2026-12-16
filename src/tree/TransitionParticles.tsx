import { useEffect, useMemo, useRef } from 'react'
import { createPortal } from 'react-dom'
import {
  BOOMBOX_ALBUM,
  BOOMBOX_ALPHA_SCALE,
  BOOMBOX_BOUNDS,
  BOOMBOX_GLOW_SCALE,
  BOOMBOX_RADIUS_SCALE,
  boomboxSparkle,
  buildBoomboxPoints,
} from './boombox/shape'

export type StageRect = { x: number; y: number; width: number; height: number }
type Phase = 'scatter' | 'gather'

type Props = {
  phase: Phase
  sourceRect: StageRect
  albumCover: string
  onPhaseDone: (phase: Phase) => void
}

const SCATTER_MS = 1000
const GATHER_MS = 1400
const NEEDLE_COLOR: [number, number, number] = [1, 0.62, 0.32]

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)
const ease = (t: number) => t * t * (3 - 2 * t)
const smoothRange = (a: number, b: number, x: number) => ease(clamp01((x - a) / (b - a)))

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

function makeMapper(rect: StageRect) {
  const bounds = BOOMBOX_BOUNDS
  const bw = bounds.maxX - bounds.minX
  const bh = bounds.maxY - bounds.minY
  const pad = Math.min(rect.width, rect.height) * 0.03
  const scale = Math.min((rect.width - pad * 2) / bw, (rect.height - pad * 2) / bh)
  const cx = rect.x + rect.width / 2
  const cy = rect.y + rect.height / 2
  const centerX = (bounds.minX + bounds.maxX) / 2
  const centerY = (bounds.minY + bounds.maxY) / 2
  return {
    scale,
    x: (v: number) => cx + (v - centerX) * scale,
    y: (v: number) => cy - (v - centerY) * scale,
  }
}

function seededRand(i: number, salt: number) {
  const v = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453
  return v - Math.floor(v)
}

// 全屏转场：收录机 + 专辑先散到满屏，再在播放器界面从满屏聚拢
export default function TransitionParticles({
  phase,
  sourceRect,
  albumCover,
  onPhaseDone,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const points = useMemo(() => buildBoomboxPoints(), [])
  // 每个粒子散开后的满屏归一化坐标（0..1），全程固定不变
  const scatter = useMemo(
    () =>
      points.map((_, i) => ({
        u: 0.02 + seededRand(i, 1.7) * 0.96,
        v: 0.02 + seededRand(i, 4.3) * 0.96,
      })),
    [points]
  )

  const phaseRef = useRef<Phase>(phase)
  const sourceRectRef = useRef(sourceRect)
  const startRef = useRef(performance.now())
  const targetRectRef = useRef<StageRect | null>(null)
  const doneRef = useRef(false)
  const onDoneRef = useRef(onPhaseDone)
  onDoneRef.current = onPhaseDone
  sourceRectRef.current = sourceRect

  const coverRef = useRef<HTMLImageElement | null>(null)

  useEffect(() => {
    if (!albumCover) {
      coverRef.current = null
      return
    }
    const img = new Image()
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

  // 阶段切换：重置计时；进入聚拢阶段时测量播放器里收录机的位置
  useEffect(() => {
    phaseRef.current = phase
    startRef.current = performance.now()
    doneRef.current = false
    targetRectRef.current = null
    if (phase === 'gather') {
      const el = document.querySelector('.player-stage')
      if (el) {
        const r = el.getBoundingClientRect()
        targetRectRef.current = { x: r.x, y: r.y, width: r.width, height: r.height }
      }
    }
  }, [phase])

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
        g.addColorStop(0.22, `rgba(${r}, ${gr}, ${b}, 0.85)`)
        g.addColorStop(0.55, `rgba(${r}, ${gr}, ${b}, 0.28)`)
        g.addColorStop(1, `rgba(${r}, ${gr}, ${b}, 0)`)
        c.fillStyle = g
        c.fillRect(0, 0, 64, 64)
        sprites.set(key, sp)
      }
      return sp
    }

    const drawAlbum = (
      mapper: ReturnType<typeof makeMapper>,
      img: HTMLImageElement,
      alpha: number
    ) => {
      if (alpha <= 0.005 || !img.complete || img.naturalWidth <= 0) return
      const half = BOOMBOX_ALBUM.half
      const x0 = mapper.x(BOOMBOX_ALBUM.cx - half)
      const y0 = mapper.y(BOOMBOX_ALBUM.cy + half)
      const size = half * 2 * mapper.scale
      ctx.globalCompositeOperation = 'source-over'
      ctx.save()
      roundRectPath(ctx, x0, y0, size, size, size * 0.035)
      ctx.clip()
      ctx.globalAlpha = 0.97 * alpha
      ctx.drawImage(img, x0, y0, size, size)
      ctx.restore()
      ctx.globalCompositeOperation = 'lighter'
      ctx.strokeStyle = `rgba(140, 180, 255, ${0.55 * alpha})`
      ctx.lineWidth = Math.max(1, mapper.scale * 0.0045)
      roundRectPath(ctx, x0, y0, size, size, size * 0.035)
      ctx.stroke()
      ctx.globalCompositeOperation = 'source-over'
    }

    const drawNeedle = (mapper: ReturnType<typeof makeMapper>, alpha: number) => {
      if (alpha <= 0.01) return
      const needleSprite = spriteFor(NEEDLE_COLOR)
      const radius = 0.0065 * mapper.scale
      const s = Math.max(2, radius * BOOMBOX_GLOW_SCALE)
      const nx = -0.2
      ctx.globalCompositeOperation = 'lighter'
      ctx.globalAlpha = Math.min(1, alpha)
      for (let i = 0; i <= 9; i++) {
        const ty = 0.1 + (0.092 * i) / 9
        const X = mapper.x(nx)
        const Y = mapper.y(ty)
        ctx.drawImage(needleSprite, X - s, Y - s, s * 2, s * 2)
      }
      ctx.globalAlpha = 1
    }

    const draw = () => {
      if (disposed) return
      const now = performance.now()
      const ph = phaseRef.current
      if (ph === 'gather' && !targetRectRef.current) {
        const el = document.querySelector('.player-stage')
        if (el) {
          const r = el.getBoundingClientRect()
          targetRectRef.current = { x: r.x, y: r.y, width: r.width, height: r.height }
        }
      }
      const raw = clamp01((now - startRef.current) / (ph === 'scatter' ? SCATTER_MS : GATHER_MS))
      const q = ease(raw)
      const tsec = now / 1000
      const breath = 0.97 + 0.03 * Math.sin(tsec * 0.55)

      const source = makeMapper(sourceRectRef.current)
      const target = targetRectRef.current ? makeMapper(targetRectRef.current) : null
      const mapper = ph === 'scatter' ? source : target
      const intensity = ph === 'scatter' ? 1.45 : 1.0

      ctx.clearRect(0, 0, W, H)
      ctx.globalCompositeOperation = 'lighter'

      if (mapper) {
        for (let i = 0; i < points.length; i++) {
          const pt = points[i]
          const scatterX = scatter[i].u * W
          const scatterY = scatter[i].v * H
          const shapeX = mapper.x(pt.x)
          const shapeY = mapper.y(pt.y)
          const X = ph === 'scatter' ? shapeX + (scatterX - shapeX) * q : scatterX + (shapeX - scatterX) * q
          const Y = ph === 'scatter' ? shapeY + (scatterY - shapeY) * q : scatterY + (shapeY - scatterY) * q
          const sprite = spriteFor(pt.color)
          const radius = pt.size * mapper.scale * BOOMBOX_RADIUS_SCALE
          const s = Math.max(2, radius * BOOMBOX_GLOW_SCALE)
          const alpha =
            pt.alpha *
            boomboxSparkle(tsec, pt.phase, pt.twinkle) *
            BOOMBOX_ALPHA_SCALE *
            intensity
          ctx.globalAlpha = Math.min(1, alpha)
          ctx.drawImage(sprite, X - s, Y - s, s * 2, s * 2)
        }
        ctx.globalAlpha = 1

        // 橙色指针：散开时淡出，聚拢末尾淡入
        const needleFade =
          ph === 'scatter'
            ? 1 - smoothRange(0, 0.45, raw)
            : smoothRange(0.82, 1, raw)
        drawNeedle(mapper, needleFade * BOOMBOX_ALPHA_SCALE * intensity * breath)

        // 专辑封面
        const img = coverRef.current
        if (img) {
          const coverAlpha =
            ph === 'scatter'
              ? 1 - smoothRange(0, 0.6, raw)
              : smoothRange(0.55, 1, raw)
          drawAlbum(mapper, img, coverAlpha)
        }
      }

      ctx.globalCompositeOperation = 'source-over'
      ctx.globalAlpha = 1

      if (!doneRef.current && raw >= 1) {
        doneRef.current = true
        onDoneRef.current(ph)
      }
      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)

    return () => {
      disposed = true
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [points, scatter])

  return createPortal(
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        width: '100vw',
        height: '100vh',
        zIndex: 60,
        pointerEvents: 'none',
      }}
    />,
    document.body
  )
}

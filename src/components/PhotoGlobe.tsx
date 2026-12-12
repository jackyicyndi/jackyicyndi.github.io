import { useEffect, useMemo, useRef, useState } from 'react'

type Props = {
  photos: string[]
}

type Particle = {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
  size: number
}

// 照片立在圆柱面上，围成一圈：平视过去就是圆柱体的那一面。
const ROW_OFFSETS = [-2, -1, 0, 1, 2]
const ROW_OPACITY: Record<number, number> = { [-2]: 0.5, [-1]: 0.78, 0: 1, 1: 0.78, 2: 0.5 }

const PERSPECTIVE = 2200
// 边缘消散带：|sin| 超过 0.93 开始快速化散，到 0.995 完全消失
const FADE_START = 0.962
const FADE_END = 0.999
const MAX_PARTICLES = 420

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)

export default function PhotoGlobe({ photos }: Props) {
  const ringRef = useRef<HTMLDivElement>(null)
  const dustRef = useRef<HTMLCanvasElement>(null)
  const cellRefs = useRef<(HTMLElement | null)[]>([])
  const lastOpacity = useRef<number[]>([])
  const lastFactor = useRef<number[]>([])
  const dustState = useRef<{ particles: Particle[]; ctx: CanvasRenderingContext2D | null }>({
    particles: [],
    ctx: null,
  })

  const [geom, setGeom] = useState({ R: 560, w: 52, h: 68, cols: 44, back: 800 })

  useEffect(() => {
    const calc = () => {
      const R = Math.min(860, Math.max(320, window.innerWidth * 0.57))
      const w = Math.min(60, Math.max(38, R * 0.074))
      const h = w * 1.3
      const cols = Math.max(18, Math.round((2 * Math.PI * R) / (w * 1.55)))
      setGeom({ R, w, h, cols, back: R + 100 })
    }
    calc()
    window.addEventListener('resize', calc)
    return () => window.removeEventListener('resize', calc)
  }, [])

  const items = useMemo(() => {
    const { R, h, cols } = geom
    const gapY = h * 1.06
    const out: { key: string; src: string; row: number; u: number; transform: string }[] = []

    for (const row of ROW_OFFSETS) {
      for (let col = 0; col < cols; col++) {
        const deg = (col / cols) * 360
        const index = out.length
        out.push({
          key: `${row}-${col}`,
          src: photos[index % photos.length],
          row,
          u: (deg * Math.PI) / 180,
          transform:
            `translate(-50%, -50%) rotateY(${deg.toFixed(2)}deg) ` +
            `translateZ(${R.toFixed(1)}px) translateY(${(row * gapY).toFixed(1)}px)`,
        })
      }
    }
    return out
  }, [geom, photos])

  useEffect(() => {
    const el = ringRef.current
    const canvas = dustRef.current
    if (!el || !canvas) return

    const ctx = canvas.getContext('2d')
    dustState.current.ctx = ctx

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const state = { rotation: 0, velocity: 0, dragging: false, lastX: 0 }
    const gapY = geom.h * 1.06
    const { R, cols, back } = geom

    let raf = 0
    let prev = performance.now()
    const speed = 4 // 度/秒

    const resizeCanvas = () => {
      const w = canvas.clientWidth
      const h = canvas.clientHeight
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr)
        canvas.height = Math.round(h * dpr)
        if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      }
    }

    // 每一帧：按位置更新每张照片的透明度（边缘淡出），并从正在淡出的卡片上喷粒子
    const updateEdges = (rotDeg: number) => {
      const rot = (rotDeg * Math.PI) / 180
      const cx = canvas.clientWidth / 2
      const cy = canvas.clientHeight / 2
      const list = dustState.current.particles
      const canEmit = list.length < MAX_PARTICLES

      for (let col = 0; col < cols; col++) {
        const a = (col / cols) * Math.PI * 2 + rot
        const sin = Math.sin(a)
        const edge = Math.abs(sin)
        const factor =
          edge <= FADE_START ? 1 : clamp01((FADE_END - edge) / (FADE_END - FADE_START))

        const x = R * sin
        const z = R * Math.cos(a) - back
        const scale = PERSPECTIVE / (PERSPECTIVE - z)
        const sx = cx + x * scale
        const side = sin > 0 ? 1 : -1
        const halfW = (geom.w * scale * Math.abs(Math.cos(a))) / 2
        const halfH = (geom.h * scale) / 2

        for (let ri = 0; ri < ROW_OFFSETS.length; ri++) {
          const index = ri * cols + col
          const node = cellRefs.current[index]
          const opacity = ROW_OPACITY[ROW_OFFSETS[ri]] * factor
          const sy = cy + ROW_OFFSETS[ri] * gapY * scale

          // 刚进入消散带：把整张照片“打碎”，按卡片面积喷出一片粒子
          if (canEmit && factor < 0.82 && (lastFactor.current[index] ?? 1) >= 0.82) {
            const burst = 20
            for (let k = 0; k < burst; k++) {
              list.push({
                x: sx + (Math.random() - 0.5) * 2 * halfW,
                y: sy + (Math.random() - 0.5) * 2 * halfH,
                vx: side > 0 ? 34 + Math.random() * 90 : 30 + Math.random() * 70,
                vy: (Math.random() - 0.5) * 60,
                life: 0,
                maxLife: 1.1 + Math.random() * 1.2,
                size: 0.6 + Math.random() * 1.5,
              })
            }
          }
          lastFactor.current[index] = factor

          if (node && Math.abs((lastOpacity.current[index] ?? 1) - opacity) > 0.015) {
            node.style.opacity = opacity.toFixed(3)
            lastOpacity.current[index] = opacity
          }

          // 消散过程中持续少量溢出
          if (canEmit && factor < 0.99 && Math.random() < (1 - factor) * 0.07) {
            list.push({
              x: sx + (Math.random() - 0.5) * 2 * halfW,
              y: sy + (Math.random() - 0.5) * 2 * halfH,
              vx: side > 0 ? 30 + Math.random() * 80 : 26 + Math.random() * 64,
              vy: (Math.random() - 0.5) * 40,
              life: 0,
              maxLife: 1 + Math.random() * 0.9,
              size: 0.7 + Math.random() * 1.4,
            })
          }
        }
      }
    }

    const drawDust = (dt: number) => {
      if (!ctx) return
      const list = dustState.current.particles
      ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight)
      ctx.globalCompositeOperation = 'lighter'

      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i]
        p.life += dt
        if (p.life >= p.maxLife) {
          list.splice(i, 1)
          continue
        }
        p.x += p.vx * dt
        p.y += p.vy * dt

        const t = p.life / p.maxLife
        const alpha = Math.sin(Math.PI * t) * 0.8
        ctx.fillStyle = `rgba(200, 218, 255, ${alpha.toFixed(3)})`
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalCompositeOperation = 'source-over'
    }

    const tick = (now: number) => {
      const dt = Math.min((now - prev) / 1000, 0.05)
      prev = now

      if (!state.dragging) {
        state.rotation += (speed + state.velocity) * dt
        state.velocity *= Math.pow(0.02, dt)
        if (Math.abs(state.velocity) < 0.3) state.velocity = 0
      }
      el.style.transform = `translateZ(${-back}px) rotateY(${state.rotation}deg)`

      resizeCanvas()
      updateEdges(state.rotation)
      drawDust(dt)

      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)

    const isInteractive = (target: EventTarget | null) =>
      target instanceof Element && !!target.closest('a, button, input')

    const onDown = (e: PointerEvent) => {
      if (isInteractive(e.target)) return
      state.dragging = true
      state.lastX = e.clientX
      state.velocity = 0
      document.body.classList.add('is-dragging')
    }
    const onMove = (e: PointerEvent) => {
      if (!state.dragging) return
      const dx = e.clientX - state.lastX
      state.lastX = e.clientX
      state.rotation += dx * 0.22
      state.velocity = dx * 3
    }
    const onUp = () => {
      state.dragging = false
      document.body.classList.remove('is-dragging')
    }

    window.addEventListener('pointerdown', onDown)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      document.body.classList.remove('is-dragging')
    }
  }, [geom])

  return (
    <div className="ring-scene">
      <div className="ring-tilt">
        <div className="ring" ref={ringRef}>
          {items.map((item, index) => (
            <figure
              className="cell"
              key={item.key}
              ref={(node) => {
                cellRefs.current[index] = node
              }}
              style={{
                opacity: ROW_OPACITY[item.row],
                width: `${geom.w}px`,
                height: `${geom.h}px`,
                transform: item.transform,
              }}
            >
              <img
                src={item.src}
                alt=""
                draggable={false}
                decoding="async"
                onError={(e) => {
                  e.currentTarget.style.visibility = 'hidden'
                }}
              />
            </figure>
          ))}
        </div>
      </div>
      <canvas className="dust" ref={dustRef} aria-hidden="true" />
    </div>
  )
}

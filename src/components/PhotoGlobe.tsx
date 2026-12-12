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
// 只让最靠边的这几列产生粒子（|sin| 越大越靠边）
const EDGE_THRESHOLD = 0.93
const MAX_PARTICLES = 260

export default function PhotoGlobe({ photos }: Props) {
  const ringRef = useRef<HTMLDivElement>(null)
  const dustRef = useRef<HTMLCanvasElement>(null)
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
    const out: { key: string; src: string; row: number; transform: string }[] = []

    for (const row of ROW_OFFSETS) {
      for (let col = 0; col < cols; col++) {
        const deg = (col / cols) * 360
        const index = out.length
        out.push({
          key: `${row}-${col}`,
          src: photos[index % photos.length],
          row,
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

    const emit = (rotDeg: number) => {
      const list = dustState.current.particles
      if (list.length > MAX_PARTICLES) return

      const rot = (rotDeg * Math.PI) / 180
      const cx = canvas.clientWidth / 2
      const cy = canvas.clientHeight / 2
      const { R, cols, back } = geom

      for (let col = 0; col < cols; col++) {
        const a = (col / cols) * Math.PI * 2 + rot
        const sin = Math.sin(a)
        if (Math.abs(sin) < EDGE_THRESHOLD) continue

        const x = R * sin
        const z = R * Math.cos(a) - back
        const scale = PERSPECTIVE / (PERSPECTIVE - z)
        const side = sin > 0 ? 1 : -1

        for (const row of ROW_OFFSETS) {
          if (Math.random() > 0.055) continue
          const sx = cx + x * scale + (side < 0 ? -20 - Math.random() * 50 : Math.random() * 14)
          const sy = cy + row * gapY * scale + (Math.random() - 0.5) * 16
          list.push({
            x: sx,
            y: sy,
            vx: side > 0 ? 24 + Math.random() * 70 : 20 + Math.random() * 55,
            vy: (Math.random() - 0.5) * 34,
            life: 0,
            maxLife: 1 + Math.random() * 0.9,
            size: 0.7 + Math.random() * 1.3,
          })
        }
      }
    }

    const drawDust = (dt: number) => {
      if (!ctx) return
      const list = dustState.current.particles
      const w = canvas.clientWidth
      const h = canvas.clientHeight
      ctx.clearRect(0, 0, w, h)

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
        const alpha = Math.sin(Math.PI * t) * 0.75
        ctx.fillStyle = `rgba(198, 216, 255, ${alpha.toFixed(3)})`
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
      el.style.transform = `translateZ(${-geom.back}px) rotateY(${state.rotation}deg)`

      resizeCanvas()
      emit(state.rotation)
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
          {items.map((item) => (
            <figure
              className="cell"
              key={item.key}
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

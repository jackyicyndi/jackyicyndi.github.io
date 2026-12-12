import { useEffect, useMemo, useRef, useState } from 'react'

type Props = {
  photos: string[]
}

// 三层圆管位置（角度制）：中圈正对镜头 → 正方；内外两圈向外/向内翻折 → 压扁
const ROWS = [50, 90, 130]

// 立体照片星环：照片贴在圆管表面，围成一圈悬在标题后面。
export default function PhotoGlobe({ photos }: Props) {
  const ringRef = useRef<HTMLDivElement>(null)
  const [geom, setGeom] = useState({ R: 340, r: 74, w: 38, cols: 32 })

  useEffect(() => {
    const calc = () => {
      const R = Math.min(330, Math.max(180, window.innerWidth * 0.215))
      const r = R * 0.22
      const w = Math.min(42, Math.max(28, R * 0.11))
      // 每张卡之间留出约 1.7 倍卡宽的间距，避免叠在一起
      const cols = Math.max(14, Math.round((2 * Math.PI * R) / (w * 1.7)))
      setGeom({ R, r, w, cols })
    }
    calc()
    window.addEventListener('resize', calc)
    return () => window.removeEventListener('resize', calc)
  }, [])

  const items = useMemo(() => {
    const { R, r, cols } = geom
    const out: { key: string; src: string; transform: string }[] = []

    for (const vDeg of ROWS) {
      const v = (vDeg * Math.PI) / 180
      for (let col = 0; col < cols; col++) {
        const u = (col / cols) * Math.PI * 2
        const cosU = Math.cos(u)
        const sinU = Math.sin(u)
        const cosV = Math.cos(v)
        const sinV = Math.sin(v)

        const x = (R + r * cosV) * cosU
        const y = (R + r * cosV) * sinU
        const z = r * sinV

        // 法线指向圆管外表面
        const nx = cosV * cosU
        const ny = cosV * sinU
        const nz = sinV

        const yaw = (Math.atan2(nx, nz) * 180) / Math.PI
        const pitch = (-Math.asin(ny) * 180) / Math.PI
        const index = out.length

        out.push({
          key: `${vDeg}-${col}`,
          src: photos[index % photos.length],
          transform:
            `translate(-50%, -50%) translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${z.toFixed(1)}px) ` +
            `rotateY(${yaw.toFixed(1)}deg) rotateX(${pitch.toFixed(1)}deg)`,
        })
      }
    }
    return out
  }, [geom, photos])

  useEffect(() => {
    const el = ringRef.current
    if (!el) return

    const state = { rotation: 0, velocity: 0, dragging: false, lastX: 0 }
    let raf = 0
    let prev = performance.now()
    const speed = 4 // 度/秒

    const tick = (now: number) => {
      const dt = Math.min((now - prev) / 1000, 0.05)
      prev = now
      if (!state.dragging) {
        state.rotation += (speed + state.velocity) * dt
        state.velocity *= Math.pow(0.02, dt)
        if (Math.abs(state.velocity) < 0.3) state.velocity = 0
      }
      el.style.transform = `rotateZ(${state.rotation}deg)`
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
  }, [])

  return (
    <div className="ring-scene">
      <div className="ring-tilt">
        <div className="ring" ref={ringRef}>
          {items.map((item) => (
            <figure
              className="cell"
              key={item.key}
              style={{
                width: `${geom.w}px`,
                height: `${geom.w * 1.28}px`,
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
    </div>
  )
}

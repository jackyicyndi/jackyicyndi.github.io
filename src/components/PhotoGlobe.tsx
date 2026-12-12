import { useEffect, useMemo, useRef, useState } from 'react'

type Props = {
  photos: string[]
}

// 照片立在圆柱面上，围成一圈：平视过去就是圆柱体的那一面。
// 中间的位置正对镜头，越往左右两侧越转过去。
const ROW_OFFSETS = [-2, -1, 0, 1, 2]
// 上下两排稍微透明，让照片墙的边缘融进星空
const ROW_OPACITY: Record<number, number> = { [-2]: 0.5, [-1]: 0.78, 0: 1, 1: 0.78, 2: 0.5 }

// 与 CSS 里的 perspective 保持一致，用来估算每张照片在屏幕上的横向位置
const PERSPECTIVE = 2200

export default function PhotoGlobe({ photos }: Props) {
  const ringRef = useRef<HTMLDivElement>(null)
  const cellRefs = useRef<(HTMLElement | null)[]>([])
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
    const out: { key: string; src: string; u: number; row: number; transform: string }[] = []

    for (const row of ROW_OFFSETS) {
      for (let col = 0; col < cols; col++) {
        const deg = (col / cols) * 360
        const index = out.length
        out.push({
          key: `${row}-${col}`,
          src: photos[index % photos.length],
          u: (deg * Math.PI) / 180,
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
    if (!el) return

    const state = { rotation: 0, velocity: 0, dragging: false, lastX: 0 }
    let raf = 0
    let prev = performance.now()
    let lastClassTick = 0
    const speed = 4 // 度/秒

    // 按屏幕横向位置给卡片加“消散 / 出现”效果：右边散开成粒子，左边由粒子聚拢
    const markSides = (rotation: number) => {
      const rot = (rotation * Math.PI) / 180
      const halfW = window.innerWidth * 0.5
      for (let i = 0; i < items.length; i++) {
        const node = cellRefs.current[i]
        if (!node) continue
        const a = items[i].u + rot
        const x = geom.R * Math.sin(a)
        const z = geom.R * Math.cos(a) - geom.back
        const t = (x * (PERSPECTIVE / (PERSPECTIVE - z))) / halfW

        if (t > 0.34) {
          node.classList.add('dissolve')
          node.classList.remove('appear')
        } else if (t < -0.34) {
          node.classList.add('appear')
          node.classList.remove('dissolve')
        } else {
          node.classList.remove('dissolve', 'appear')
        }
      }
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

      if (now - lastClassTick > 140) {
        lastClassTick = now
        markSides(state.rotation)
      }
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
  }, [geom, items])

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
    </div>
  )
}

import { useEffect, useMemo, useRef, useState } from 'react'

type Props = {
  photos: string[]
  count?: number
}

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5))

// 立体照片球：count 张照片均匀分布在球面上，每张的正面朝球外。
// 正对镜头的那几张是正方的，越往边缘越是压扁、变形。
export default function PhotoGlobe({ photos, count = 110 }: Props) {
  const globeRef = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ r: 420, w: 64 })

  useEffect(() => {
    const calc = () => {
      const base = Math.min(window.innerWidth, window.innerHeight)
      setSize({
        r: Math.max(190, Math.min(base * 0.62, 600)),
        w: Math.max(34, Math.min(70, base * 0.07)),
      })
    }
    calc()
    window.addEventListener('resize', calc)
    return () => window.removeEventListener('resize', calc)
  }, [])

  const items = useMemo(() => {
    const R = size.r
    // 照片多就一张不落，照片少先循环铺满
    const total = photos.length >= 90 ? photos.length : count
    return Array.from({ length: total }, (_, i) => {
      // 斐波那契球：均匀铺开，不会在两极堆积
      const y = 1 - (i / Math.max(total - 1, 1)) * 2
      const ring = Math.sqrt(Math.max(0, 1 - y * y))
      const theta = i * GOLDEN_ANGLE
      const x = Math.cos(theta) * ring
      const z = Math.sin(theta) * ring

      const yaw = (Math.atan2(x, z) * 180) / Math.PI
      const pitch = (-Math.asin(y) * 180) / Math.PI

      return {
        key: `${i}`,
        src: photos[i % photos.length],
        transform:
          `translate(-50%, -50%) translate3d(${(x * R).toFixed(1)}px, ${(y * R).toFixed(1)}px, ${(z * R).toFixed(1)}px) ` +
          `rotateY(${yaw.toFixed(1)}deg) rotateX(${pitch.toFixed(1)}deg)`,
      }
    })
  }, [count, photos, size.r])

  useEffect(() => {
    const el = globeRef.current
    if (!el) return

    const state = { rotation: 0, velocity: 0, dragging: false, lastX: 0 }
    let raf = 0
    let prev = performance.now()
    const speed = 5 // 度/秒

    const tick = (now: number) => {
      const dt = Math.min((now - prev) / 1000, 0.05)
      prev = now
      if (!state.dragging) {
        state.rotation += (speed + state.velocity) * dt
        state.velocity *= Math.pow(0.02, dt)
        if (Math.abs(state.velocity) < 0.3) state.velocity = 0
      }
      el.style.transform = `rotateY(${state.rotation}deg)`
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
      state.rotation += dx * 0.28
      state.velocity = dx * 4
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
    <div className="globe-scene">
      <div className="globe-tilt">
        <div className="globe" ref={globeRef}>
          {items.map((item) => (
            <figure
              className="cell"
              key={item.key}
              style={{
                width: `${size.w}px`,
                height: `${size.w * 1.25}px`,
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

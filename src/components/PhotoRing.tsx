import { useEffect, useRef, useState, type CSSProperties } from 'react'

type Props = {
  photos: string[]
}

// 3D 照片环：n 张照片均匀站在一个圆柱面上，整体绕 Y 轴自转。
// 支持拖拽：按住左右拖动可以手动转，松手后有惯性。
export default function PhotoRing({ photos }: Props) {
  const ringRef = useRef<HTMLDivElement>(null)
  const [cardW, setCardW] = useState(160)
  const [radius, setRadius] = useState(300)

  const count = Math.max(photos.length, 1)
  const step = 360 / count

  // 半径由卡片宽度和数量推出来：n 边形的外接圆半径，再乘系数留出间距
  useEffect(() => {
    const calc = () => {
      const w = Math.min(190, Math.max(110, window.innerWidth * 0.155))
      setCardW(w)
      const ideal = (w / 2 / Math.tan(Math.PI / count)) * 1.06 + w * 0.04
      // 再用“屏幕宽度 - 半张卡”兜底，保证圆环两侧不会被裁掉
      setRadius(Math.min(ideal, window.innerWidth * 0.46 - w * 0.55))
    }
    calc()
    window.addEventListener('resize', calc)
    return () => window.removeEventListener('resize', calc)
  }, [count])

  useEffect(() => {
    const el = ringRef.current
    if (!el) return

    const state = {
      rotation: -step / 2,
      velocity: 0,
      dragging: false,
      lastX: 0,
    }

    let raf = 0
    let last = performance.now()
    const baseSpeed = 7 // 度/秒，自转速度

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now

      if (!state.dragging) {
        state.rotation += (baseSpeed + state.velocity) * dt
        state.velocity *= Math.pow(0.015, dt) // 摩擦衰减
        if (Math.abs(state.velocity) < 0.4) state.velocity = 0
      }

      el.style.transform = `rotateY(${state.rotation}deg)`
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)

    const onDown = (e: PointerEvent) => {
      state.dragging = true
      state.lastX = e.clientX
      state.velocity = 0
      el.classList.add('is-dragging')
      el.setPointerCapture(e.pointerId)
    }
    const onMove = (e: PointerEvent) => {
      if (!state.dragging) return
      const dx = e.clientX - state.lastX
      state.lastX = e.clientX
      state.rotation += dx * 0.32
      state.velocity = dx * 5
    }
    const onUp = () => {
      state.dragging = false
      el.classList.remove('is-dragging')
    }

    el.addEventListener('pointerdown', onDown)
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerup', onUp)
    el.addEventListener('pointercancel', onUp)

    return () => {
      cancelAnimationFrame(raf)
      el.removeEventListener('pointerdown', onDown)
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerup', onUp)
      el.removeEventListener('pointercancel', onUp)
    }
  }, [step])

  return (
    <div
      className="stage"
      style={
        {
          height: `clamp(320px, ${Math.round(radius * 1.3)}px, 560px)`,
          '--ring-size': `${Math.round(radius * 2.2)}px`,
        } as CSSProperties
      }
    >
      <div className="tilt">
        <div className="ring" ref={ringRef}>
          {photos.map((src, i) => (
            <figure
              className="photo"
              key={src + i}
              style={{
                width: `${cardW}px`,
                height: `${cardW * 1.32}px`,
                transform: `translate(-50%, -50%) rotateY(${i * step}deg) translateZ(${radius}px)`,
              }}
            >
              <img src={src} alt={`照片 ${i + 1}`} draggable={false} loading="lazy" />
            </figure>
          ))}
        </div>
      </div>
    </div>
  )
}

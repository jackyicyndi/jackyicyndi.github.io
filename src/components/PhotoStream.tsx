import { useEffect, useMemo, useRef, useState } from 'react'

type Props = {
  photos: string[]
}

// 照片条从左往右滚动，两端做淡入淡出；可以按住左右拖动。
const SPEEDS = [32, 42, 36, 46] // 每一行的速度，稍作差异有点视差
const EDGE_FADE = 160 // 两侧淡出带的宽度（px）

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)

export default function PhotoStream({ photos }: Props) {
  const stripsRef = useRef<(HTMLDivElement | null)[]>([])
  const nodeRefs = useRef<(HTMLElement | null)[][]>([])
  const opacityCache = useRef<number[][]>([])

  const [geom, setGeom] = useState({ rows: 3, itemW: 120, itemH: 156, step: 136, perCopy: 12 })

  useEffect(() => {
    const calc = () => {
      const rows = window.innerWidth < 640 ? 3 : 4
      const itemW = Math.round(Math.min(104, Math.max(68, window.innerWidth * 0.07)))
      const itemH = Math.round(itemW * 1.3)
      const gap = 10
      const step = itemW + gap
      const perCopy = Math.ceil((window.innerWidth + itemW * 2) / step) + 1
      setGeom({ rows, itemW, itemH, step, perCopy })
    }
    calc()
    window.addEventListener('resize', calc)
    return () => window.removeEventListener('resize', calc)
  }, [])

  // 每条带子放两份同样的内容：偏移量按“一份的宽度”取模，就能无缝循环
  // 把照片按行切成互不重复的几段：160 张 → 4 行 × 40 张
  const rowsData = useMemo(() => {
    const perRow = Math.max(1, Math.floor(photos.length / geom.rows))
    return Array.from({ length: geom.rows }, (_, r) =>
      Array.from(
        { length: geom.perCopy * 2 },
        (_, i) => photos[(r * perRow + (i % perRow)) % photos.length],
      ),
    )
  }, [geom, photos])

  useEffect(() => {
    const { rows, itemW, step, perCopy } = geom
    const stripW = perCopy * step

    const state = {
      offsets: Array.from({ length: rows }, () => -stripW),
      dragging: false,
      lastX: 0,
      velocity: 0,
    }

    opacityCache.current = Array.from({ length: rows }, () => [])

    let raf = 0
    let prev = performance.now()

    const wrap = (v: number) => {
      // 顺时针（向右）滚动时 offset 增大；模到 [-stripW, 0)
      let out = v % stripW
      if (out > 0) out -= stripW
      return out
    }

    const tick = (now: number) => {
      const dt = Math.min((now - prev) / 1000, 0.05)
      prev = now
      const W = window.innerWidth

      for (let r = 0; r < rows; r++) {
        const strip = stripsRef.current[r]
        if (!strip) continue

        let offset = state.offsets[r]
        if (!state.dragging) {
          offset += (SPEEDS[r % SPEEDS.length] + state.velocity) * dt
        }
        offset = wrap(offset)
        state.offsets[r] = offset
        strip.style.transform = `translate3d(${offset}px, 0, 0)`

        const rowNodes = nodeRefs.current[r]
        if (!rowNodes) continue
        const cache = (opacityCache.current[r] ||= [])

        for (let i = 0; i < rowNodes.length; i++) {
          const node = rowNodes[i]
          if (!node) continue
          const x = i * step + offset

          const fadeIn = clamp01((x + itemW) / EDGE_FADE)
          const fadeOut = clamp01((W - (x + itemW)) / EDGE_FADE)
          const opacity = Math.min(fadeIn, fadeOut)

          if (Math.abs((cache[i] ?? -1) - opacity) > 0.02) {
            node.style.opacity = opacity.toFixed(3)
            cache[i] = opacity
          }
        }
      }

      // 松手后的惯性
      if (!state.dragging && Math.abs(state.velocity) > 1) {
        state.velocity *= Math.pow(0.06, dt)
      } else if (!state.dragging) {
        state.velocity = 0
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
      if (Math.abs(dx) < 0.5) return
      for (let r = 0; r < rows; r++) {
        state.offsets[r] = wrap(state.offsets[r] + dx)
      }
      state.velocity = dx * 16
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
    <div className="stream">
      {rowsData.map((row, r) => (
        <div
          className="strip"
          key={r}
          ref={(el) => {
            stripsRef.current[r] = el
          }}
          style={{ height: `${geom.itemH}px` }}
        >
          {row.map((src, i) => (
            <figure
              className="shot"
              key={`${r}-${i}`}
              ref={(el) => {
                if (!nodeRefs.current[r]) nodeRefs.current[r] = []
                nodeRefs.current[r][i] = el
              }}
              style={{
                width: `${geom.itemW}px`,
                height: `${geom.itemH}px`,
                marginRight: `${geom.step - geom.itemW}px`,
              }}
            >
              <img
                src={src}
                alt=""
                draggable={false}
                loading="lazy"
                decoding="async"
                onError={(e) => {
                  e.currentTarget.style.visibility = 'hidden'
                }}
              />
            </figure>
          ))}
        </div>
      ))}
    </div>
  )
}

import { useEffect, useMemo, useRef, useState } from 'react'

type Props = {
  photos: string[]
}

// 照片条从左往右滚动，两端做淡入淡出。
const SPEEDS = [22, 28, 25] // 每一行的速度，稍作差异有点视差
const EDGE_FADE = 160 // 两侧淡出带的宽度（px）

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)

export default function PhotoStream({ photos }: Props) {
  const stripsRef = useRef<(HTMLDivElement | null)[]>([])
  const nodeRefs = useRef<(HTMLElement | null)[][]>([])
  const opacityCache = useRef<number[][]>([])
  const stateRef = useRef<{ offsets: number[] }>({ offsets: [0, 0, 0] })

  const [geom, setGeom] = useState({ rows: 3, itemW: 120, itemH: 156, step: 136, perCopy: 12 })

  useEffect(() => {
    const calc = () => {
      const rows = window.innerWidth < 640 ? 2 : 3
      const itemW = Math.round(Math.min(132, Math.max(76, window.innerWidth * 0.082)))
      const itemH = Math.round(itemW * 1.3)
      const gap = 12
      const step = itemW + gap
      const perCopy = Math.ceil((window.innerWidth + itemW * 2) / step) + 1
      setGeom({ rows, itemW, itemH, step, perCopy })
    }
    calc()
    window.addEventListener('resize', calc)
    return () => window.removeEventListener('resize', calc)
  }, [])

  // 每条带子放两份同样的内容，滚到边界时回退一格即可无缝衔接
  const rowsData = useMemo(() => {
    return Array.from({ length: geom.rows }, (_, r) =>
      Array.from({ length: geom.perCopy * 2 }, (_, i) => photos[(i + r * 3) % photos.length]),
    )
  }, [geom, photos])

  useEffect(() => {
    const { rows, itemW, step, perCopy } = geom
    const stripW = perCopy * step

    stateRef.current.offsets = Array.from({ length: rows }, (_, r) => -stripW - r * step * 0.5)
    opacityCache.current = Array.from({ length: rows }, () => [])

    let raf = 0
    let prev = performance.now()

    const tick = (now: number) => {
      const dt = Math.min((now - prev) / 1000, 0.05)
      prev = now
      const W = window.innerWidth

      for (let r = 0; r < rows; r++) {
        const strip = stripsRef.current[r]
        if (!strip) continue

        let offset = stateRef.current.offsets[r] + SPEEDS[r % SPEEDS.length] * dt
        if (offset >= -stripW) offset = -stripW - step
        stateRef.current.offsets[r] = offset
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

      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)

    return () => cancelAnimationFrame(raf)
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

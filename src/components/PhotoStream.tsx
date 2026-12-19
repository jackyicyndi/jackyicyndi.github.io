import { useEffect, useMemo, useRef, useState } from 'react'

type Props = {
  photos: string[]
}

// 四行共用同一条 1→60 的序列，各自起点错开；速度不同保留视差。
const SPEEDS = [32, 42, 36, 46]
const EDGE_FADE = 160 // 两侧淡出带的宽度（px）
// 首尾两行整体压暗，中间两行保持原样
const ROW_OPACITY = [0.55, 1, 1, 0.28]

// 60 张照片拼成一张 10×6 的雪碧图，整页只请求一次
const SPRITE_COLS = 10
const SPRITE_ROWS = 6
// 雪碧图文件名固定；更新照片后改版本号，避免浏览器继续用旧缓存。
const SPRITE_URL = '/sprite.webp?v=20261219-02'

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)

export default function PhotoStream({ photos }: Props) {
  const stripsRef = useRef<(HTMLDivElement | null)[]>([])
  const nodeRefs = useRef<(HTMLElement | null)[][]>([])
  const opacityCache = useRef<number[][]>([])

  const [geom, setGeom] = useState({ rows: 4, itemW: 100, itemH: 130, step: 110, perCopy: 13 })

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

  // 每行都按“整条 60 张”的顺序排布，只是起点错开；循环长度 = 60 格的宽度
  const rowsData = useMemo(() => {
    const total = Math.max(photos.length, 1)
    const stride = Math.max(1, Math.floor(total / geom.rows))
    const length = total + geom.perCopy + 2
    return Array.from({ length: geom.rows }, (_, r) =>
      Array.from({ length }, (_, i) => (r * stride + i) % total),
    )
  }, [geom, photos])

  useEffect(() => {
    const { rows, itemW, step } = geom
    const total = Math.max(photos.length, 1)
    const stripW = total * step

    const state = {
      offsets: Array.from({ length: rows }, (_, r) => -stripW - r * step * 2),
      dragging: false,
      lastX: 0,
      velocity: 0,
    }

    opacityCache.current = Array.from({ length: rows }, () => [])

    let raf = 0
    let prev = performance.now()

    const wrap = (v: number) => {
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
        const rowOpacity = ROW_OPACITY[r] ?? 1

        for (let i = 0; i < rowNodes.length; i++) {
          const node = rowNodes[i]
          if (!node) continue
          const x = i * step + offset

          const fadeIn = clamp01((x + itemW) / EDGE_FADE)
          const fadeOut = clamp01((W - (x + itemW)) / EDGE_FADE)
          const opacity = Math.min(fadeIn, fadeOut) * rowOpacity

          if (Math.abs((cache[i] ?? -1) - opacity) > 0.02) {
            node.style.opacity = opacity.toFixed(3)
            cache[i] = opacity
          }
        }
      }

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
  }, [geom, photos])

  const spriteW = SPRITE_COLS * geom.itemW
  const spriteH = SPRITE_ROWS * geom.itemH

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
          {row.map((photoIndex, i) => (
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
                backgroundImage: `url(${SPRITE_URL})`,
                backgroundSize: `${spriteW}px ${spriteH}px`,
                backgroundPosition: `${-(photoIndex % SPRITE_COLS) * geom.itemW}px ${
                  -Math.floor(photoIndex / SPRITE_COLS) * geom.itemH
                }px`,
              }}
            />
          ))}
        </div>
      ))}
    </div>
  )
}

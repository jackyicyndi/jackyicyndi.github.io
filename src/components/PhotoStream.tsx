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

// 照片条从左往右滚动：右端碎成粒子消失，左端由粒子聚拢出现。
const SPEEDS = [26, 34, 30] // 每一行的速度，稍作差异有点视差
const EDGE_FADE = 175 // 两侧淡出带的宽度（px）
const MAX_PARTICLES = 600

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)

export default function PhotoStream({ photos }: Props) {
  const stripsRef = useRef<(HTMLDivElement | null)[]>([])
  const nodeRefs = useRef<(HTMLElement | null)[][]>([])
  const opacityCache = useRef<number[][]>([])
  const dustRef = useRef<HTMLCanvasElement>(null)
  const canvasCtx = useRef<CanvasRenderingContext2D | null>(null)
  const stateRef = useRef<{ offsets: number[]; particles: Particle[] }>({
    offsets: [0, 0, 0],
    particles: [],
  })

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

  // 每条带子放两份同样的内容，滚动到边界时平移一格即可无缝衔接
  const rowsData = useMemo(() => {
    return Array.from({ length: geom.rows }, (_, r) => {
      const list = Array.from({ length: geom.perCopy * 2 }, (_, i) => photos[(i + r * 3) % photos.length])
      return list
    })
  }, [geom, photos])

  useEffect(() => {
    const canvas = dustRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    canvasCtx.current = ctx

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const { rows, itemW, itemH, step, perCopy } = geom
    const stripW = perCopy * step

    // 初始化每条带子的起点偏移
    stateRef.current.offsets = Array.from({ length: rows }, (_, r) => -stripW - r * step * 0.5)
    opacityCache.current = Array.from({ length: rows }, () => [])

    let raf = 0
    let prev = performance.now()

    const resizeCanvas = () => {
      const w = canvas.clientWidth
      const h = canvas.clientHeight
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr)
        canvas.height = Math.round(h * dpr)
        if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      }
    }

    const tick = (now: number) => {
      const dt = Math.min((now - prev) / 1000, 0.05)
      prev = now
      resizeCanvas()

      const W = canvas.clientWidth
      const H = canvas.clientHeight
      const list = stateRef.current.particles
      const rowGap = 14
      const totalH = rows * itemH + (rows - 1) * rowGap
      const startY = (H - totalH) / 2

      for (let r = 0; r < rows; r++) {
        const strip = stripsRef.current[r]
        if (!strip) continue

        let offset = stateRef.current.offsets[r] + SPEEDS[r % SPEEDS.length] * dt
        if (offset >= -stripW) offset = -stripW - step // 越过边界后回退一格，画面无缝
        stateRef.current.offsets[r] = offset
        strip.style.transform = `translate3d(${offset}px, 0, 0)`

        const rowY = startY + r * (itemH + rowGap)

        for (let i = 0; i < nodeRefs.current[r].length; i++) {
          const node = nodeRefs.current[r][i]
          if (!node) continue
          const x = i * step + offset

          // 左右两侧的淡入淡出
          const fadeIn = clamp01((x + itemW) / EDGE_FADE)
          const fadeOut = clamp01((W - (x + itemW)) / EDGE_FADE)
          const opacity = Math.min(fadeIn, fadeOut)

          const cache = (opacityCache.current[r] ||= [])
          const cached = cache[i]
          if (cached === undefined || Math.abs(cached - opacity) > 0.02) {
            node.style.opacity = opacity.toFixed(3)
            cache[i] = opacity
          }

          // 正在消失/出现的照片：从画面里喷出粒子
          if (opacity < 0.97 && list.length < MAX_PARTICLES) {
            const rate = (1 - opacity) * 0.85
            if (Math.random() < rate) {
              const px = x + Math.random() * itemW
              const py = rowY + Math.random() * itemH
              const inward = x + itemW / 2 < W / 2 ? 1 : -1
              list.push({
                x: Math.max(-20, Math.min(W + 20, px)),
                y: py,
                vx: inward * (14 + Math.random() * 58),
                vy: (Math.random() - 0.5) * 40,
                life: 0,
                maxLife: 0.9 + Math.random() * 1.1,
                size: 0.7 + Math.random() * 1.6,
              })
            }
          }
        }
      }

      if (ctx) {
        ctx.clearRect(0, 0, W, H)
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

      raf = requestAnimationFrame(tick)
    }

    raf = requestAnimationFrame(tick)

    const onResize = () => resizeCanvas()
    window.addEventListener('resize', onResize)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', onResize)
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
                decoding="async"
                onError={(e) => {
                  e.currentTarget.style.visibility = 'hidden'
                }}
              />
            </figure>
          ))}
        </div>
      ))}
      <canvas className="dust" ref={dustRef} aria-hidden="true" />
    </div>
  )
}

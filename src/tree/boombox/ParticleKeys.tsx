import { useEffect, useRef } from 'react'
import { KEYS_BOUNDS, buildKeys } from './keysShape'
import { getEffectDpr } from '../../lib/deviceProfile'

type Props = {
  playing: boolean
  onKey: (index: number) => void
}

const KEYS = buildKeys()
const KEY_LABELS = ['上一首', '快退 15 秒', '播放或暂停', '快进 15 秒', '下一首']

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)

// 用光粒子绘制的 5 个收音机实体按键；上面覆盖透明点击区域，按下时键帽下沉变亮
export default function ParticleKeys({ playing, onKey }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const playingRef = useRef(playing)
  playingRef.current = playing
  const hoverRef = useRef(-1)
  const pressRef = useRef([0, 0, 0, 0, 0])

  useEffect(() => {
    const canvas = canvasRef.current
    const wrap = wrapRef.current
    if (!canvas || !wrap) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = getEffectDpr()
    let W = 1
    let H = 1
    let raf = 0
    let disposed = false

    const sprites = new Map<string, HTMLCanvasElement>()
    const spriteFor = (color: [number, number, number]) => {
      const key = color.join(',')
      let sp = sprites.get(key)
      if (!sp) {
        sp = document.createElement('canvas')
        sp.width = 64
        sp.height = 64
        const c = sp.getContext('2d')!
        const g = c.createRadialGradient(32, 32, 0, 32, 32, 32)
        const r = Math.min(255, Math.round(color[0] * 255))
        const gr = Math.min(255, Math.round(color[1] * 255))
        const b = Math.min(255, Math.round(color[2] * 255))
        g.addColorStop(0, `rgba(${r}, ${gr}, ${b}, 1)`)
        g.addColorStop(0.16, `rgba(${r}, ${gr}, ${b}, 0.95)`)
        g.addColorStop(0.42, `rgba(${r}, ${gr}, ${b}, 0.38)`)
        g.addColorStop(0.72, `rgba(${r}, ${gr}, ${b}, 0.08)`)
        g.addColorStop(1, `rgba(${r}, ${gr}, ${b}, 0)`)
        c.fillStyle = g
        c.fillRect(0, 0, 64, 64)
        sprites.set(key, sp)
      }
      return sp
    }

    const resize = () => {
      const rect = wrap.getBoundingClientRect()
      W = Math.max(1, rect.width)
      H = Math.max(1, rect.height)
      canvas.width = Math.round(W * dpr)
      canvas.height = Math.round(H * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(wrap)

    const bounds = KEYS_BOUNDS
    const bw = bounds.maxX - bounds.minX
    const bh = bounds.maxY - bounds.minY
    const centerX = (bounds.minX + bounds.maxX) / 2
    const centerY = (bounds.minY + bounds.maxY) / 2

    const draw = (now: number) => {
      if (disposed) return
      ctx.clearRect(0, 0, W, H)
      const tsec = now / 1000
      const pad = Math.min(W, H) * 0.02
      const scale = Math.min((W - pad * 2) / bw, (H - pad * 2) / bh)
      const cx = W / 2
      const cy = H / 2
      const mapX = (x: number) => cx + (x - centerX) * scale
      const mapY = (y: number) => cy - (y - centerY) * scale

      ctx.globalCompositeOperation = 'lighter'
      for (let i = 0; i < KEYS.length; i++) {
        const key = KEYS[i]
        const start = pressRef.current[i]
        const held = start > 0 ? clamp01(1 - (now - start) / 180) : 0
        const press = held * held
        const shiftY = -0.018 * press
        const boost = 1 + 0.25 * press + (hoverRef.current === i ? 0.1 : 0)

        const drawPoints = (points: typeof key.body) => {
          for (const p of points) {
            const X = mapX(p.x)
            const Y = mapY(p.y + shiftY)
            const radius = p.size * scale * 0.56
            const s = Math.max(1, radius * 2.0)
            const sp = spriteFor(p.color)
            const phase = p.x * 37.1 + p.y * 61.7
            const twinkle = 0.94 + 0.06 * Math.sin(tsec * 0.6 + phase)
            ctx.globalAlpha = Math.min(1, p.alpha * boost * twinkle * 0.92)
            ctx.drawImage(sp, X - s, Y - s, s * 2, s * 2)
          }
        }

        drawPoints(key.body)
        if (i === 2) {
          const symbols = playingRef.current ? key.pauseSymbols : key.playSymbols
          if (symbols) drawPoints(symbols)
        } else {
          drawPoints(key.symbols)
        }
      }
      ctx.globalAlpha = 1
      ctx.globalCompositeOperation = 'source-over'
      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)

    return () => {
      disposed = true
      cancelAnimationFrame(raf)
      ro.disconnect()
    }
  }, [])

  return (
    <div className="player-keys" ref={wrapRef}>
      <canvas ref={canvasRef} className="player-keys-canvas" aria-hidden="true" />
      <div className="player-key-hit">
        {KEY_LABELS.map((label, i) => (
          <button
            key={i}
            type="button"
            className="player-key-hit-btn"
            aria-label={label}
            onPointerDown={() => {
              pressRef.current[i] = performance.now()
            }}
            onPointerEnter={() => {
              hoverRef.current = i
            }}
            onPointerLeave={() => {
              if (hoverRef.current === i) hoverRef.current = -1
            }}
            onClick={() => onKey(i)}
          />
        ))}
      </div>
    </div>
  )
}

import { useEffect, useRef, type KeyboardEvent, type PointerEvent } from 'react'
import { FADER_BOUNDS, buildFader } from './faderShape'
import { getEffectDpr } from '../../lib/deviceProfile'

type Props = {
  value: number
  onChange: (value: number) => void
  disabled?: boolean
}

const FADER = buildFader()
const clamp01 = (value: number) => (value < 0 ? 0 : value > 1 ? 1 : value)

// 用光粒子绘制的竖向 DJ 音量推子；上面覆盖透明交互层，和五个粒子按键并排
export default function ParticleFader({ value, onChange, disabled = false }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const valueRef = useRef(value)
  valueRef.current = value
  const hoverRef = useRef(false)
  const dragRef = useRef(false)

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

    const bounds = FADER_BOUNDS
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

      const v = clamp01(valueRef.current)
      const capY = FADER.capTravelMin + v * (FADER.capTravelMax - FADER.capTravelMin)
      const boost = 1 + (hoverRef.current ? 0.1 : 0) + (dragRef.current ? 0.18 : 0)

      const drawPoints = (
        points: typeof FADER.body,
        yOffset = 0,
        alphaScale = 1,
        maxY?: number
      ) => {
        for (const p of points) {
          if (maxY !== undefined && p.y > maxY) continue
          const X = mapX(p.x)
          const Y = mapY(p.y + yOffset)
          const radius = p.size * scale * 0.56
          const s = Math.max(1, radius * 2.0)
          const sp = spriteFor(p.color)
          const phase = p.x * 37.1 + p.y * 61.7
          const twinkle = 0.94 + 0.06 * Math.sin(tsec * 0.55 + phase)
          ctx.globalAlpha = Math.min(1, p.alpha * alphaScale * boost * twinkle * 0.94)
          ctx.drawImage(sp, X - s, Y - s, s * 2, s * 2)
        }
      }

      ctx.globalCompositeOperation = 'lighter'
      drawPoints(FADER.body, 0, 1)
      drawPoints(FADER.fill, 0, 0.95, capY)
      drawPoints(FADER.cap, capY, 1)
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

  const updateFromPointer = (clientY: number, target: HTMLElement) => {
    const rect = target.getBoundingClientRect()
    if (rect.height <= 0) return
    onChange(clamp01(1 - (clientY - rect.top) / rect.height))
  }

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (disabled) return
    if (event.pointerType === 'mouse' && event.button !== 0) return
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    dragRef.current = true
    updateFromPointer(event.clientY, event.currentTarget)
  }

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return
    updateFromPointer(event.clientY, event.currentTarget)
  }

  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return
    dragRef.current = false
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return
    let next = value
    switch (event.key) {
      case 'ArrowUp':
      case 'ArrowRight':
        next = value + 0.05
        break
      case 'ArrowDown':
      case 'ArrowLeft':
        next = value - 0.05
        break
      case 'PageUp':
        next = value + 0.1
        break
      case 'PageDown':
        next = value - 0.1
        break
      case 'Home':
        next = 0
        break
      case 'End':
        next = 1
        break
      default:
        return
    }
    event.preventDefault()
    onChange(clamp01(next))
  }

  const percent = Math.round(value * 100)

  return (
    <div className="player-fader" ref={wrapRef}>
      <canvas ref={canvasRef} className="player-fader-canvas" aria-hidden="true" />
      <div
        className="player-fader-hit"
        role="slider"
        aria-label="音量"
        aria-orientation="vertical"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-valuetext={`${percent}%`}
        aria-disabled={disabled || undefined}
        tabIndex={disabled ? -1 : 0}
        style={{ pointerEvents: disabled ? 'none' : 'auto', cursor: disabled ? 'default' : 'ns-resize' }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onLostPointerCapture={() => {
          dragRef.current = false
        }}
        onPointerEnter={() => {
          hoverRef.current = true
        }}
        onPointerLeave={() => {
          hoverRef.current = false
        }}
        onKeyDown={handleKeyDown}
      />
    </div>
  )
}

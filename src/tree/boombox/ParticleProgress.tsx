import { useEffect, useRef } from 'react'
import { getEffectDpr } from '../../lib/deviceProfile'

type Props = {
  progress: number
  getPulse?: () => number
  getSpectrum?: () => Uint8Array | null
}

const SILVER: [number, number, number] = [0.83, 0.9, 1]
const WHITE: [number, number, number] = [1, 1, 1]
const AMBER: [number, number, number] = [1, 0.68, 0.4]

const clamp01 = (value: number) => (value < 0 ? 0 : value > 1 ? 1 : value)

function seededRand(i: number, salt: number) {
  const v = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453
  return v - Math.floor(v)
}

const BAR_TEXTURE = Array.from({ length: 64 }, (_, i) => 0.66 + seededRand(i, 2.4) * 0.5)
const DUST = Array.from({ length: 22 }, (_, i) => ({
  u: seededRand(i, 2.1),
  phase: seededRand(i, 6.2) * Math.PI * 2,
  size: 0.38 + seededRand(i, 8.3) * 0.35,
  alpha: 0.12 + seededRand(i, 4.4) * 0.22,
  speed: 0.35 + seededRand(i, 9.1) * 0.35,
}))

// 进度条：细小粒子轨道 + 随音乐跳动的频谱柱状波形 + 圆形拖拽头
export default function ParticleProgress({ progress, getPulse, getSpectrum }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const progressRef = useRef(progress)
  progressRef.current = progress
  const getPulseRef = useRef(getPulse)
  getPulseRef.current = getPulse
  const getSpectrumRef = useRef(getSpectrum)
  getSpectrumRef.current = getSpectrum

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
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
    const sprite = spriteFor(SILVER)
    const amberSprite = spriteFor(AMBER)
    const whiteSprite = spriteFor(WHITE)

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      W = Math.max(1, rect.width)
      H = Math.max(1, rect.height)
      canvas.width = Math.round(W * dpr)
      canvas.height = Math.round(H * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(canvas)

    const draw = (now: number) => {
      if (disposed) return
      ctx.clearRect(0, 0, W, H)
      const tsec = now / 1000
      const p = clamp01(progressRef.current)
      const pulse = clamp01(getPulseRef.current?.() ?? 0)
      const spectrum = getSpectrumRef.current?.() ?? null
      const pad = 6
      const usable = Math.max(1, W - pad * 2)
      const headX = pad + p * usable
      const beat = Math.min(1, pulse * 1.15)
      const env = Math.min(1.7, pulse * 1.6)
      const baselineY = H - 7 - beat * 10
      const maxHeight = Math.max(10, baselineY - 4)

      const drawDot = (
        x: number,
        y: number,
        color: [number, number, number],
        alpha: number,
        size: number
      ) => {
        if (alpha <= 0.004) return
        const sp = color === AMBER ? amberSprite : color === WHITE ? whiteSprite : sprite
        const s = Math.max(0.9, size * 1.75)
        ctx.globalAlpha = Math.min(1, alpha)
        ctx.drawImage(sp, x - s, y - s, s * 2, s * 2)
      }

      ctx.globalCompositeOperation = 'lighter'

      // 频谱柱：细粒子竖线，随音频和节奏上下跳动
      const barCount = 56
      for (let i = 0; i < barCount; i++) {
        const t = i / (barCount - 1)
        const x = pad + t * usable
        let band: number
        if (spectrum && spectrum.length > 0) {
          // 低频在左，高频在右；取一小块频段平均值让柱子更稳定
          const start = Math.floor(t * (spectrum.length - 1))
          const end = Math.min(spectrum.length, start + 2)
          let sum = 0
          for (let j = start; j < end; j++) sum += spectrum[j]
          band = Math.pow(sum / Math.max(1, end - start) / 255, 0.8)
        } else {
          band = 0.28 + 0.42 * (0.5 + 0.5 * Math.sin(tsec * 1.7 + i * 0.37))
        }
        const texture = BAR_TEXTURE[i % BAR_TEXTURE.length]
        const height = maxHeight * Math.min(1, (0.08 + env * (0.5 + 0.9 * band)) * texture)
        const played = x <= headX
        const color = played ? AMBER : SILVER
        const baseAlpha = played ? 0.8 : 0.44
        const step = Math.max(2, 2.2)
        const count = Math.max(1, Math.ceil(height / step))
        for (let j = 0; j < count; j++) {
          const y = baselineY - j * step
          const twinkle = 0.86 + 0.14 * Math.sin(tsec * 1.4 + i * 0.61 + j * 0.24)
          drawDot(x, y, color, baseAlpha * twinkle, 0.62)
        }
        if (count > 0) {
          const tipY = baselineY - (count - 1) * step
          drawDot(x, tipY, WHITE, played ? 0.55 : 0.3, 0.78)
        }
      }

      // 细粒子基线
      const railCount = Math.max(42, Math.round(usable / 3.2))
      for (let i = 0; i <= railCount; i++) {
        const t = i / railCount
        const x = pad + t * usable
        const y = baselineY + Math.sin(i * 1.7 + t * 8.0) * 0.35
        const twinkle = 0.92 + 0.08 * Math.sin(tsec * 0.55 + t * 31.0 + i * 1.1)
        drawDot(x, y, SILVER, 0.26 * twinkle, 0.52)
        if (x <= headX) drawDot(x, y, AMBER, 0.6 * twinkle, 0.66)
      }

      // 轨道周围的细尘
      for (const d of DUST) {
        const x = pad + d.u * usable
        const twinkle = 0.5 + 0.5 * Math.sin(tsec * d.speed + d.phase)
        const y = baselineY - 2 + Math.sin(tsec * 0.55 + d.phase) * 3
        drawDot(x, y, SILVER, d.alpha * twinkle, d.size)
      }

      // 圆形拖拽头：白色粒子圆点 + 琥珀侧光；参考图右侧的圆点
      const headY = baselineY - 1.5
      const headSize = Math.max(2.4, H * 0.012)
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + tsec * 0.25
        drawDot(headX + Math.cos(a) * headSize * 0.55, headY + Math.sin(a) * headSize * 0.55, AMBER, pulse > 0.05 ? 0.42 : 0.25, 0.42)
      }
      drawDot(headX, headY, WHITE, 0.92, headSize)
      drawDot(headX - headSize * 0.48, headY, AMBER, 0.5, 0.5)
      drawDot(headX + headSize * 0.48, headY, AMBER, 0.5, 0.5)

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

  return <canvas ref={canvasRef} className="player-progress-particles" aria-hidden="true" />
}

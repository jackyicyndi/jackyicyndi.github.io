import { useEffect, useRef } from 'react'
import { colorToCss, type RGB } from '../lib/albumColor'
import { auroraPlayback } from '../lib/auroraPlayback'
import { detectIsMobileDevice } from '../lib/deviceProfile'

type AuroraBlob = {
  x: number
  y: number
  rx: number
  ry: number
  rotation: number
  color: RGB
  alpha: number
  driftX: number
  driftY: number
  periodX: number
  periodY: number
  phase: number
  rotationAmp: number
}

// #FF8A9A = rgb(255, 138, 154) = hsl(352, 100%, 77%)
const PRIMARY: RGB = [255 / 255, 138 / 255, 154 / 255]
const LIGHT: RGB = [255 / 255, 170 / 255, 182 / 255]
const DEEP: RGB = [255 / 255, 118 / 255, 148 / 255]

const BLOBS: AuroraBlob[] = [
  { x: 0.12, y: 0.16, rx: 0.34, ry: 0.19, rotation: -0.34, color: PRIMARY, alpha: 0.34, driftX: 0.14, driftY: 0.09, periodX: 19, periodY: 24, phase: 0.4, rotationAmp: 0.22 },
  { x: 0.33, y: 0.07, rx: 0.28, ry: 0.14, rotation: 0.22, color: LIGHT, alpha: 0.2, driftX: 0.11, driftY: 0.07, periodX: 23, periodY: 20, phase: 1.3, rotationAmp: 0.18 },
  { x: 0.56, y: 0.23, rx: 0.4, ry: 0.2, rotation: 0.12, color: DEEP, alpha: 0.3, driftX: 0.13, driftY: 0.08, periodX: 21, periodY: 18, phase: 2.1, rotationAmp: 0.2 },
  { x: 0.84, y: 0.15, rx: 0.32, ry: 0.16, rotation: -0.3, color: PRIMARY, alpha: 0.3, driftX: 0.12, driftY: 0.08, periodX: 24, periodY: 22, phase: 3.0, rotationAmp: 0.18 },
  { x: 0.28, y: 0.56, rx: 0.38, ry: 0.21, rotation: -0.16, color: PRIMARY, alpha: 0.22, driftX: 0.14, driftY: 0.1, periodX: 18, periodY: 23, phase: 4.2, rotationAmp: 0.16 },
  { x: 0.74, y: 0.52, rx: 0.36, ry: 0.2, rotation: 0.2, color: LIGHT, alpha: 0.19, driftX: 0.13, driftY: 0.1, periodX: 22, periodY: 18, phase: 5.1, rotationAmp: 0.16 },
  { x: 0.5, y: 0.8, rx: 0.44, ry: 0.22, rotation: -0.05, color: PRIMARY, alpha: 0.18, driftX: 0.15, driftY: 0.1, periodX: 20, periodY: 26, phase: 6.2, rotationAmp: 0.12 },
  { x: 0.86, y: 0.84, rx: 0.3, ry: 0.15, rotation: 0.12, color: LIGHT, alpha: 0.14, driftX: 0.11, driftY: 0.08, periodX: 25, periodY: 19, phase: 0.9, rotationAmp: 0.12 },
  { x: 0.09, y: 0.86, rx: 0.3, ry: 0.16, rotation: -0.25, color: PRIMARY, alpha: 0.15, driftX: 0.1, driftY: 0.08, periodX: 21, periodY: 24, phase: 2.7, rotationAmp: 0.14 },
  { x: 0.47, y: 0.4, rx: 0.5, ry: 0.22, rotation: 0.04, color: DEEP, alpha: 0.17, driftX: 0.13, driftY: 0.09, periodX: 17, periodY: 22, phase: 4.9, rotationAmp: 0.12 },
]

const TAU = Math.PI * 2
const LOW_RES = 0.58
// 全屏范围再放大一点、漂移再快一点
const SIZE_BOOST = 1.16
const SPEED_BOOST = 1.35
const DRIFT_BOOST = 1.18

function seededRand(i: number, salt: number) {
  const v = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453
  return v - Math.floor(v)
}

const AURORA_PARTICLE_COUNT =
  typeof window !== 'undefined' && detectIsMobileDevice() ? 90 : 120

const PARTICLES = Array.from({ length: AURORA_PARTICLE_COUNT }, (_, i) => ({
  x: 0.04 + seededRand(i, 1.1) * 0.92,
  y: 0.04 + seededRand(i, 2.7) * 0.92,
  phase: seededRand(i, 4.1) * TAU,
  speed: 0.45 + seededRand(i, 5.6) * 0.7,
  size: 0.8 + Math.pow(seededRand(i, 6.4), 2) * 2.5,
  alpha: 0.28 + seededRand(i, 7.9) * 0.62,
  swayX: 0.025 + seededRand(i, 8.8) * 0.04,
  swayY: 0.03 + seededRand(i, 9.5) * 0.04,
}))

// 极光背景：粉色光斑全屏缓慢漂移、互相融合；极淡噪点由 CSS 叠加。
// 播放时整团极光会变大、变亮，不随节拍明暗闪烁；同时出现专辑主色光粒子。
export default function AuroraBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let W = 1
    let H = 1
    let raf = 0
    let disposed = false
    let activation = 0
    let cluster = 0
    let pulse = 0
    let lastNow = performance.now()
    let particleSprite: HTMLCanvasElement | null = null
    let particleSpriteKey = ''

    const resize = () => {
      W = Math.max(1, Math.round(window.innerWidth * LOW_RES))
      H = Math.max(1, Math.round(window.innerHeight * LOW_RES))
      canvas.width = W
      canvas.height = H
    }

    const particleSpriteFor = (color: RGB) => {
      const key = color.map((v) => v.toFixed(3)).join(',')
      if (particleSprite && particleSpriteKey === key) return particleSprite
      const sprite = document.createElement('canvas')
      sprite.width = 64
      sprite.height = 64
      const c = sprite.getContext('2d')
      if (!c) return null
      const g = c.createRadialGradient(32, 32, 0, 32, 32, 32)
      g.addColorStop(0, colorToCss(color, 1))
      g.addColorStop(0.22, colorToCss(color, 0.88))
      g.addColorStop(0.55, colorToCss(color, 0.3))
      g.addColorStop(1, colorToCss(color, 0))
      c.fillStyle = g
      c.fillRect(0, 0, 64, 64)
      particleSprite = sprite
      particleSpriteKey = key
      return sprite
    }

    const draw = (now: number) => {
      if (disposed) return
      const t = now / 1000
      const dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000))
      lastNow = now

      const targetActivation = auroraPlayback.active ? 1 : 0
      activation += (targetActivation - activation) * Math.min(1, dt * 6)
      const targetCluster = auroraPlayback.clustered ? 1 : 0
      const targetPulse = auroraPlayback.clustered ? auroraPlayback.pulse : 0
      cluster += (targetCluster - cluster) * Math.min(1, dt * 5)
      pulse += (targetPulse - pulse) * Math.min(1, dt * 16)

      ctx.clearRect(0, 0, W, H)
      ctx.globalCompositeOperation = 'screen'

      const clusterSize = 1 - cluster * 0.38
      const clusterBeat = Math.min(1, pulse * 1.35)
      const grow =
        (1 + activation * 0.32) * SIZE_BOOST * clusterSize * (1 + cluster * clusterBeat * 0.5)
      const alphaBoost =
        (1 + activation * 0.28) * (1 + cluster * (0.55 + clusterBeat * 1.0))
      const driftGain = (1 + activation * 0.3) * DRIFT_BOOST
      const spread = 1 + activation * 0.18

      for (const blob of BLOBS) {
        const speed = SPEED_BOOST
        const driftX = Math.sin((t * speed / blob.periodX) * TAU + blob.phase) * blob.driftX * driftGain
        const driftY = Math.cos((t * speed / blob.periodY) * TAU + blob.phase * 1.7) * blob.driftY * driftGain
        const normalX = 0.5 + (blob.x - 0.5) * spread + driftX
        const normalY = 0.5 + (blob.y - 0.5) * spread + driftY
        const clusterX = 0.5 + ((blob.x - 0.5) * spread + driftX) * 0.38
        const clusterY = 0.36 + ((blob.y - 0.5) * spread + driftY) * 0.38
        const x = (normalX + (clusterX - normalX) * cluster) * W
        const y = (normalY + (clusterY - normalY) * cluster) * H
        const rotation =
          blob.rotation + Math.sin((t * speed / (blob.periodX * 1.3)) * TAU + blob.phase * 0.7) * blob.rotationAmp
        const breathe = 0.9 + 0.1 * Math.sin((t / (blob.periodX * 0.82)) * TAU + blob.phase * 1.5)
        const alpha = blob.alpha * breathe * alphaBoost
        const [r, g, b] = blob.color

        ctx.save()
        ctx.translate(x, y)
        ctx.rotate(rotation)
        ctx.scale(blob.rx * W * grow, blob.ry * H * grow)
        const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
        gradient.addColorStop(0, `rgba(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)}, ${Math.min(1, alpha)})`)
        gradient.addColorStop(0.38, `rgba(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)}, ${Math.min(1, alpha * 0.52)})`)
        gradient.addColorStop(0.7, `rgba(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)}, ${Math.min(1, alpha * 0.16)})`)
        gradient.addColorStop(1, `rgba(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)}, 0)`)
        ctx.fillStyle = gradient
        ctx.beginPath()
        ctx.arc(0, 0, 1, 0, TAU)
        ctx.fill()
        ctx.restore()
      }

      // 播放时出现的同色粒子：专辑主色，匀速漂浮闪烁（不再随节拍脉冲）
      if (activation > 0.004) {
        const color = auroraPlayback.color ?? PRIMARY
        const sprite = particleSpriteFor(color)
        if (sprite) {
          ctx.globalCompositeOperation = 'lighter'
          const minDim = Math.min(W, H)
          const sizeScale = minDim / 500
          for (const p of PARTICLES) {
            const x = (p.x + Math.sin(t * 0.12 * p.speed + p.phase) * p.swayX) * W
            const y = (p.y + Math.cos(t * 0.09 * p.speed + p.phase * 1.3) * p.swayY) * H
            const twinkle = 0.82 + 0.18 * Math.sin(t * p.speed + p.phase)
            const alpha = Math.min(
              1,
              p.alpha * activation * (0.42 + 0.28 * twinkle) * (1 + cluster * clusterBeat * 0.65)
            )
            if (alpha <= 0.005) continue
            const size = Math.max(1.5, (1.05 + p.size * 1.05) * sizeScale) * (1 + cluster * clusterBeat * 0.15)
            ctx.globalAlpha = alpha
            ctx.drawImage(sprite, x - size, y - size, size * 2, size * 2)
          }
          ctx.globalAlpha = 1
        }
      }

      ctx.globalCompositeOperation = 'source-over'
      raf = requestAnimationFrame(draw)
    }

    resize()
    lastNow = performance.now()
    raf = requestAnimationFrame(draw)
    window.addEventListener('resize', resize)
    return () => {
      disposed = true
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [])

  return (
    <div className="aurora-backdrop" aria-hidden="true">
      <canvas ref={canvasRef} className="aurora-layer" />
    </div>
  )
}

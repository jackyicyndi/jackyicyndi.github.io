import { useEffect, useMemo, useRef } from 'react'
import {
  BOOMBOX_ALPHA_SCALE,
  BOOMBOX_BIG_KNOB,
  BOOMBOX_BODY,
  BOOMBOX_BOUNDS,
  BOOMBOX_BRAND_PLATE,
  BOOMBOX_COUNTER,
  BOOMBOX_GLOW_SCALE,
  BOOMBOX_JACK,
  BOOMBOX_RADIUS_SCALE,
  BOOMBOX_REC,
  BOOMBOX_SMALL_KNOBS,
  BOOMBOX_TAPE,
  BOOMBOX_VUS,
  VU_NEEDLE_SWEEP,
  boomboxSparkle,
  buildBoomboxPoints,
  vuNeedleGeometry,
} from './shape'
import { colorToCss, tintParticleColor, type RGB } from '../../lib/albumColor'
import { getEffectDpr } from '../../lib/deviceProfile'

type Props = {
  className?: string
  getProgress?: () => number
  albumTape?: string | null
  highlight?: boolean
  paused?: boolean
  intensity?: number
  tint?: RGB | null
  getAudioLevel?: () => number
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)
const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rr = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + rr, y)
  ctx.arcTo(x + w, y, x + w, y + h, rr)
  ctx.arcTo(x + w, y + h, x, y + h, rr)
  ctx.arcTo(x, y + h, x, y, rr)
  ctx.arcTo(x, y, x + w, y, rr)
  ctx.closePath()
}

// 用光粒子画图一那台银色双喇叭收录机；和树的开场共用一条时间轴（通过 getProgress 传入 0..1）
export default function ParticleBoombox({
  className,
  getProgress,
  albumTape,
  highlight,
  paused,
  intensity,
  tint,
  getAudioLevel,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const points = useMemo(() => buildBoomboxPoints(), [])
  const progressRef = useRef(getProgress)
  progressRef.current = getProgress
  const highlightRef = useRef(!!highlight)
  highlightRef.current = !!highlight
  const pausedRef = useRef(!!paused)
  pausedRef.current = !!paused
  const intensityRef = useRef(intensity ?? 1)
  intensityRef.current = intensity ?? 1
  const tintRef = useRef<RGB | null>(tint ?? null)
  tintRef.current = tint ?? null
  const getAudioLevelRef = useRef(getAudioLevel)
  getAudioLevelRef.current = getAudioLevel
  const needleLevelRef = useRef([0, 0])
  const tintedColorsRef = useRef<RGB[] | null>(null)
  const tintKeyRef = useRef('')
  const coverRef = useRef<HTMLImageElement | null>(null)

  useEffect(() => {
    if (!albumTape) {
      coverRef.current = null
      return
    }
    const img = new Image()
    img.decoding = 'async'
    img.onload = () => {
      coverRef.current = img
    }
    img.onerror = () => {
      coverRef.current = null
    }
    img.src = albumTape
    return () => {
      img.onload = null
      img.onerror = null
    }
  }, [albumTape])

  useEffect(() => {
    const canvas = canvasRef.current
    const parent = canvas?.parentElement
    if (!canvas || !parent) return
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
      const rect = parent.getBoundingClientRect()
      W = Math.max(1, rect.width)
      H = Math.max(1, rect.height)
      canvas.width = Math.round(W * dpr)
      canvas.height = Math.round(H * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(parent)

    const bounds = BOOMBOX_BOUNDS
    const bw = bounds.maxX - bounds.minX
    const bh = bounds.maxY - bounds.minY
    const centerX = (bounds.minX + bounds.maxX) / 2
    const centerY = (bounds.minY + bounds.maxY) / 2

    const draw = (time: number) => {
      if (disposed) return
      if (!pausedRef.current) {
        const p = clamp01(progressRef.current ? progressRef.current() : 1)
        const hl = highlightRef.current
        ctx.clearRect(0, 0, W, H)
        const pad = Math.min(W, H) * 0.03
        const scale = Math.min((W - pad * 2) / bw, (H - pad * 2) / bh)
        const cx = W / 2
        const cy = H / 2
        const mapX = (x: number) => cx + (x - centerX) * scale
        const mapY = (y: number) => cy - (y - centerY) * scale
        const tsec = time / 1000
        const tint = tintRef.current
        let tintedColors: RGB[] | null = null
        if (tint) {
          const tintKey = tint.map((v) => v.toFixed(3)).join(',')
          if (tintKeyRef.current !== tintKey || !tintedColorsRef.current) {
            tintedColorsRef.current = points.map((pt) => tintParticleColor(pt.color, tint))
            tintKeyRef.current = tintKey
          }
          tintedColors = tintedColorsRef.current
        }

        // 深色实底面板：挡住背景光，避免旧播放器那种从边缘透光的问题
        const body = BOOMBOX_BODY
        const bx0 = mapX(body.minX)
        const bx1 = mapX(body.maxX)
        const by0 = mapY(body.maxY)
        const by1 = mapY(body.minY)
        ctx.save()
        ctx.globalCompositeOperation = 'source-over'
        roundRectPath(ctx, bx0, by0, bx1 - bx0, by1 - by0, body.radius * scale)
        ctx.clip()
        const bodyFill = ctx.createLinearGradient(0, by0, 0, by1)
        bodyFill.addColorStop(0, '#12151d')
        bodyFill.addColorStop(0.5, '#0a0d14')
        bodyFill.addColorStop(1, '#05070b')
        ctx.fillStyle = bodyFill
        ctx.fillRect(bx0, by0, bx1 - bx0, by1 - by0)
        if (tint) {
          ctx.fillStyle = colorToCss(tint, 0.1)
          ctx.fillRect(bx0, by0, bx1 - bx0, by1 - by0)
        }

        // 铭牌、计数器、旋钮和插孔的底色：让零件更有立体感，粒子轮廓仍然在最上层
        const brand = BOOMBOX_BRAND_PLATE
        const brandX = mapX(brand.minX)
        const brandY = mapY(brand.maxY)
        const brandW = (brand.maxX - brand.minX) * scale
        const brandH = (brand.maxY - brand.minY) * scale
        ctx.save()
        roundRectPath(ctx, brandX, brandY, brandW, brandH, Math.max(1, 0.01 * scale))
        ctx.clip()
        const brandFill = ctx.createLinearGradient(0, brandY, 0, brandY + brandH)
        brandFill.addColorStop(0, 'rgba(92, 64, 32, 0.9)')
        brandFill.addColorStop(1, 'rgba(25, 17, 11, 0.94)')
        ctx.fillStyle = brandFill
        ctx.fillRect(brandX, brandY, brandW, brandH)
        if (tint) {
          ctx.fillStyle = colorToCss(tint, 0.16)
          ctx.fillRect(brandX, brandY, brandW, brandH)
        }
        ctx.restore()

        const counter = BOOMBOX_COUNTER
        const counterX = mapX(counter.minX)
        const counterY = mapY(counter.maxY)
        const counterW = (counter.maxX - counter.minX) * scale
        const counterH = (counter.maxY - counter.minY) * scale
        const counterFill = ctx.createLinearGradient(0, counterY, 0, counterY + counterH)
        counterFill.addColorStop(0, 'rgba(28, 34, 38, 0.92)')
        counterFill.addColorStop(1, 'rgba(4, 7, 10, 0.96)')
        ctx.save()
        roundRectPath(ctx, counterX, counterY, counterW, counterH, Math.max(1, 0.008 * scale))
        ctx.clip()
        ctx.fillStyle = counterFill
        ctx.fillRect(counterX, counterY, counterW, counterH)
        ctx.restore()

        const bigKnobX = mapX(BOOMBOX_BIG_KNOB.cx)
        const bigKnobY = mapY(BOOMBOX_BIG_KNOB.cy)
        const bigKnobR = BOOMBOX_BIG_KNOB.r * scale
        const bigKnobFill = ctx.createRadialGradient(
          bigKnobX - bigKnobR * 0.35,
          bigKnobY - bigKnobR * 0.4,
          bigKnobR * 0.05,
          bigKnobX,
          bigKnobY,
          bigKnobR
        )
        bigKnobFill.addColorStop(0, 'rgba(126, 111, 90, 0.68)')
        bigKnobFill.addColorStop(0.5, 'rgba(35, 35, 39, 0.94)')
        bigKnobFill.addColorStop(1, 'rgba(4, 6, 10, 0.98)')
        ctx.beginPath()
        ctx.arc(bigKnobX, bigKnobY, bigKnobR, 0, Math.PI * 2)
        ctx.fillStyle = bigKnobFill
        ctx.fill()
        if (tint) {
          ctx.fillStyle = colorToCss(tint, 0.08)
          ctx.fill()
        }

        for (const knob of BOOMBOX_SMALL_KNOBS) {
          const knobX = mapX(knob.cx)
          const knobY = mapY(knob.cy)
          const knobR = knob.r * scale
          const knobFill = ctx.createRadialGradient(
            knobX - knobR * 0.35,
            knobY - knobR * 0.4,
            knobR * 0.05,
            knobX,
            knobY,
            knobR
          )
          knobFill.addColorStop(0, 'rgba(116, 102, 84, 0.62)')
          knobFill.addColorStop(0.55, 'rgba(29, 30, 35, 0.94)')
          knobFill.addColorStop(1, 'rgba(4, 6, 10, 0.98)')
          ctx.beginPath()
          ctx.arc(knobX, knobY, knobR, 0, Math.PI * 2)
          ctx.fillStyle = knobFill
          ctx.fill()
        }

        const jackX = mapX(BOOMBOX_JACK.cx)
        const jackY = mapY(BOOMBOX_JACK.cy)
        const jackR = BOOMBOX_JACK.r * scale
        ctx.beginPath()
        ctx.arc(jackX, jackY, jackR, 0, Math.PI * 2)
        ctx.fillStyle = 'rgba(6, 9, 13, 0.94)'
        ctx.fill()
        ctx.beginPath()
        ctx.arc(jackX, jackY, jackR * 0.5, 0, Math.PI * 2)
        ctx.fillStyle = 'rgba(0, 0, 0, 0.86)'
        ctx.fill()

        const recX = mapX(BOOMBOX_REC.cx)
        const recY = mapY(BOOMBOX_REC.cy)
        const recGlow = ctx.createRadialGradient(recX, recY, 0, recX, recY, 0.035 * scale)
        recGlow.addColorStop(0, 'rgba(255, 88, 68, 0.55)')
        recGlow.addColorStop(1, 'rgba(255, 60, 50, 0)')
        ctx.fillStyle = recGlow
        ctx.beginPath()
        ctx.arc(recX, recY, 0.035 * scale, 0, Math.PI * 2)
        ctx.fill()

        for (const vu of BOOMBOX_VUS) {
          const vx = mapX(vu.cx - vu.width / 2)
          const vy = mapY(vu.cy + vu.height / 2)
          const vw = vu.width * scale
          const vh = vu.height * scale
          ctx.save()
          roundRectPath(ctx, vx, vy, vw, vh, Math.max(1, 0.006 * scale))
          ctx.clip()
          const glass = ctx.createLinearGradient(0, vy, 0, vy + vh)
          glass.addColorStop(0, 'rgba(255, 232, 190, 0.42)')
          glass.addColorStop(0.5, 'rgba(170, 130, 80, 0.27)')
          glass.addColorStop(1, 'rgba(30, 22, 16, 0.52)')
          ctx.fillStyle = glass
          ctx.fillRect(vx, vy, vw, vh)
          const sheen = ctx.createLinearGradient(vx, vy, vx + vw * 0.7, vy + vh)
          sheen.addColorStop(0, 'rgba(255, 250, 235, 0.16)')
          sheen.addColorStop(0.35, 'rgba(255, 250, 235, 0.03)')
          sheen.addColorStop(1, 'rgba(255, 255, 255, 0)')
          ctx.fillStyle = sheen
          ctx.fillRect(vx, vy, vw, vh)
          if (tint) {
            ctx.fillStyle = colorToCss(tint, 0.14)
            ctx.fillRect(vx, vy, vw, vh)
          }
          ctx.restore()
        }
        ctx.restore()

        ctx.globalCompositeOperation = 'lighter'
        for (let i = 0; i < points.length; i++) {
          const pt = points[i]
          const start = pt.delay * 0.5
          const lp = smoothstep(start, start + 0.5, p)
          if (lp <= 0.001) continue
          const dx = pt.x - pt.sx
          const dy = pt.y - pt.sy
          const invLen = 1 / Math.max(0.0001, Math.hypot(dx, dy))
          const perp = Math.sin(Math.PI * lp) * pt.arc
          const tx = pt.sx + dx * lp - dy * invLen * perp
          const ty = pt.sy + dy * lp + dx * invLen * perp
          const X = mapX(tx)
          const Y = mapY(ty)
          const visibility = 0.5 + 0.5 * lp
          const twinkle = boomboxSparkle(tsec, pt.phase, pt.twinkle)
          const alpha =
            pt.alpha *
            visibility *
            twinkle *
            (hl ? 1.25 : 1) *
            BOOMBOX_ALPHA_SCALE *
            intensityRef.current
          const radius = pt.size * scale * (hl ? 1.12 : 1) * BOOMBOX_RADIUS_SCALE
          const sp = spriteFor(tintedColors ? tintedColors[i] : pt.color)
          const s = Math.max(1, radius * BOOMBOX_GLOW_SCALE)
          ctx.globalAlpha = Math.min(1, alpha)
          ctx.drawImage(sp, X - s, Y - s, s * 2, s * 2)
        }
        ctx.globalAlpha = 1

        // 双 VU 表指针：随音频电平跳动
        const audioLevel = Math.max(0, Math.min(1, (getAudioLevelRef.current?.() ?? 0) * 1.9))
        const needleAlphaBase =
          smoothstep(0.45, 0.9, p) * BOOMBOX_ALPHA_SCALE * (hl ? 1.2 : 1) * intensityRef.current
        if (needleAlphaBase > 0.01) {
          for (let n = 0; n < BOOMBOX_VUS.length; n++) {
            const vu = BOOMBOX_VUS[n]
            const geom = vuNeedleGeometry(vu)
            const target = Math.min(1, audioLevel * (n === 0 ? 1 : 0.92))
            const current = needleLevelRef.current[n] + (target - needleLevelRef.current[n]) * 0.28
            needleLevelRef.current[n] = current
            const angle = -VU_NEEDLE_SWEEP + current * VU_NEEDLE_SWEEP * 2
            const tipX = geom.pivotX + Math.sin(angle) * geom.length
            const tipY = geom.pivotY + Math.cos(angle) * geom.length
            const needleColor: RGB = [1, 0.9, 0.72]
            const needleSprite = spriteFor(needleColor)
            const radius = 0.0027 * scale
            const s = Math.max(1.2, radius * BOOMBOX_GLOW_SCALE)
            for (let j = 0; j <= 18; j++) {
              const t = j / 18
              const x = mapX(geom.pivotX + (tipX - geom.pivotX) * t)
              const y = mapY(geom.pivotY + (tipY - geom.pivotY) * t)
              ctx.globalAlpha = Math.min(1, needleAlphaBase * (0.45 + 0.55 * t))
              ctx.drawImage(needleSprite, x - s, y - s, s * 2, s * 2)
            }
            const px = mapX(geom.pivotX)
            const py = mapY(geom.pivotY)
            const ps = Math.max(1.5, 0.0038 * scale * BOOMBOX_GLOW_SCALE)
            ctx.globalAlpha = Math.min(1, needleAlphaBase)
            ctx.drawImage(needleSprite, px - ps, py - ps, ps * 2, ps * 2)
          }
        }
        ctx.globalAlpha = 1

        // 播放时磁带贴图显示在磁带仓；聚拢/散开时跟着粒子一起浮现/消散
        const coverAlpha = smoothstep(0.15, 0.85, p)
        const img = coverRef.current
        if (coverAlpha > 0.01 && img && img.complete && img.naturalWidth > 0) {
          const tape = BOOMBOX_TAPE
          const w = tape.width * scale
          const h = tape.height * scale
          const x0 = mapX(tape.cx) - w / 2
          const y0 = mapY(tape.cy) - h / 2
          const radius = Math.min(w, h) * 0.07
          ctx.globalCompositeOperation = 'source-over'
          ctx.save()
          roundRectPath(ctx, x0, y0, w, h, radius)
          ctx.clip()
          ctx.globalAlpha = 0.97 * coverAlpha
          ctx.drawImage(img, x0, y0, w, h)
          ctx.restore()
          ctx.globalCompositeOperation = 'lighter'
          ctx.strokeStyle = tint
            ? colorToCss(tint, Math.min(1, 0.68 * coverAlpha))
            : `rgba(140, 180, 255, ${0.55 * coverAlpha})`
          ctx.lineWidth = Math.max(1, scale * 0.0045)
          roundRectPath(ctx, x0, y0, w, h, radius)
          ctx.stroke()
          ctx.globalCompositeOperation = 'source-over'
        }
        ctx.globalCompositeOperation = 'source-over'
      }
      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)

    return () => {
      disposed = true
      cancelAnimationFrame(raf)
      ro.disconnect()
    }
  }, [points])

  return <canvas ref={canvasRef} className={className} />
}

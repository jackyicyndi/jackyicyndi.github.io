import { useEffect, useRef } from 'react'
import { getEffectDpr } from '../lib/deviceProfile'

type Star = {
  x: number
  y: number
  r: number
  phase: number
  speed: number
  base: number
}

type Meteor = {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
  len: number
}

// 星空背景：闪烁星点 + 偶尔划过的流星。
// 全部画在一张 canvas 上，避免几百个 DOM 节点。
// paused=true 时停掉动画（翻到圣诞树页时这块被 3D 画布完全挡住，没必要继续画）
export default function Starfield({ paused = false, hidden = false }: { paused?: boolean; hidden?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (paused) return
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = getEffectDpr()
    let w = 0
    let h = 0
    let stars: Star[] = []
    let meteors: Meteor[] = []
    let raf = 0
    let prev = performance.now()
    let nextMeteorAt = performance.now() + 800

    const buildStars = () => {
      const count = Math.round((w * h) / 3400)
      const cx = w / 2
      const cy = h / 2

      stars = Array.from({ length: count }, (_, i) => {
        // 60% 用极坐标铺在外围，40% 专门补在上下两条空白带（照片墙压不到的地方）
        const kind = i % 5
        let x: number
        let y: number

        if (kind < 3) {
          const theta = Math.random() * Math.PI * 2
          const rr = Math.pow(Math.random(), 0.34) * 1.15
          x = cx + Math.cos(theta) * rr * (w / 2)
          y = cy + Math.sin(theta) * rr * (h / 2)
        } else {
          x = Math.random() * w
          y = kind === 3 ? Math.random() * h * 0.23 : h - Math.random() * h * 0.23
        }

        return {
          x,
          y,
          r: 0.28 + Math.random() * 1.05,
          phase: Math.random() * Math.PI * 2,
          speed: 0.5 + Math.random() * 1.9,
          base: kind >= 3 ? 0.4 + Math.random() * 0.55 : 0.18 + Math.random() * 0.62,
        }
      })
    }

    // 星云：几团极淡的彩色径向渐变，静态预渲染，只画一次
    const resize = () => {
      w = window.innerWidth
      h = window.innerHeight
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      canvas.style.width = `${w}px`
      canvas.style.height = `${h}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      buildStars()
    }

    const spawnMeteor = () => {
      const fromLeft = Math.random() < 0.5
      const speed = 420 + Math.random() * 260
      const angle = (fromLeft ? 1 : -1) * (0.55 + Math.random() * 0.3)
      const len = 70 + Math.random() * 80
      meteors.push({
        x: fromLeft ? -60 : w + 60,
        y: Math.random() * h * 0.5,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0,
        maxLife: len / speed,
        len,
      })
    }

    const frame = (now: number) => {
      const dt = Math.min((now - prev) / 1000, 0.05)
      prev = now

      ctx.clearRect(0, 0, w, h)

      // 星点
      for (const s of stars) {
        const twinkle = 0.5 + 0.5 * Math.sin((now / 1000) * s.speed + s.phase)
        ctx.globalAlpha = Math.max(0.06, Math.min(1, s.base * (0.55 + twinkle * 0.75)))
        ctx.fillStyle = '#ffffff'
        ctx.beginPath()
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1

      // 流星
      if (now > nextMeteorAt) {
        spawnMeteor()
        nextMeteorAt = now + 1200 + Math.random() * 2200
      }

      for (const m of meteors) {
        m.life += dt
        m.x += m.vx * dt
        m.y += m.vy * dt
        const t = m.life / m.maxLife
        if (t > 1 || m.x < -200 || m.x > w + 200 || m.y > h + 200) continue

        const speed = Math.hypot(m.vx, m.vy) || 1
        const tailX = m.x - (m.vx / speed) * m.len
        const tailY = m.y - (m.vy / speed) * m.len

        const grad = ctx.createLinearGradient(m.x, m.y, tailX, tailY)
        const fade = Math.sin(Math.min(t, 1) * Math.PI)
        grad.addColorStop(0, `rgba(255, 255, 255, ${0.85 * fade})`)
        grad.addColorStop(0.4, `rgba(200, 220, 255, ${0.28 * fade})`)
        grad.addColorStop(1, 'rgba(180, 200, 255, 0)')

        ctx.strokeStyle = grad
        ctx.lineWidth = 1.1
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(m.x, m.y)
        ctx.lineTo(tailX, tailY)
        ctx.stroke()

        ctx.globalAlpha = 0.9 * fade
        ctx.fillStyle = '#ffffff'
        ctx.beginPath()
        ctx.arc(m.x, m.y, 1, 0, Math.PI * 2)
        ctx.fill()
        ctx.globalAlpha = 1
      }
      meteors = meteors.filter((m) => m.life < m.maxLife * 1.4)

      raf = requestAnimationFrame(frame)
    }

    resize()
    raf = requestAnimationFrame(frame)

    const onResize = () => resize()
    window.addEventListener('resize', onResize)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', onResize)
    }
  }, [paused])

  return <canvas ref={ref} className={`starfield${hidden ? ' is-hidden' : ''}`} aria-hidden="true" />
}

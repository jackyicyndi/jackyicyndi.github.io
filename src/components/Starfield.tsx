import { useEffect, useRef } from 'react'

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

// 星空背景：闪烁星点 + 静态星云 + 偶尔划过的流星。
// 全部画在一张 canvas 上，避免几百个 DOM 节点。
export default function Starfield() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    let w = 0
    let h = 0
    let stars: Star[] = []
    let meteors: Meteor[] = []
    let nebula: HTMLCanvasElement | null = null
    let raf = 0
    let prev = performance.now()
    let nextMeteorAt = performance.now() + 2500

    const buildStars = () => {
      const count = Math.round((w * h) / 8200)
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 0.25 + Math.random() * 0.95,
        phase: Math.random() * Math.PI * 2,
        speed: 0.5 + Math.random() * 1.9,
        base: 0.18 + Math.random() * 0.62,
      }))
    }

    // 星云：几团极淡的彩色径向渐变，静态预渲染，只画一次
    const buildNebula = () => {
      const c = document.createElement('canvas')
      c.width = Math.max(1, Math.round(w))
      c.height = Math.max(1, Math.round(h))
      const g = c.getContext('2d')
      if (!g) return
      const blobs = [
        { x: 0.18, y: 0.24, r: 0.5, color: '79, 63, 190' },
        { x: 0.82, y: 0.18, r: 0.42, color: '46, 92, 186' },
        { x: 0.7, y: 0.82, r: 0.46, color: '150, 52, 152' },
        { x: 0.12, y: 0.78, r: 0.38, color: '34, 96, 150' },
        { x: 0.5, y: 0.5, r: 0.55, color: '60, 60, 120' },
      ]
      for (const b of blobs) {
        const grad = g.createRadialGradient(
          b.x * w,
          b.y * h,
          0,
          b.x * w,
          b.y * h,
          b.r * Math.max(w, h),
        )
        grad.addColorStop(0, `rgba(${b.color}, 0.22)`)
        grad.addColorStop(0.45, `rgba(${b.color}, 0.07)`)
        grad.addColorStop(1, `rgba(${b.color}, 0)`)
        g.fillStyle = grad
        g.fillRect(0, 0, w, h)
      }
      nebula = c
    }

    const resize = () => {
      w = window.innerWidth
      h = window.innerHeight
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      canvas.style.width = `${w}px`
      canvas.style.height = `${h}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      buildStars()
      buildNebula()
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
      if (nebula) ctx.drawImage(nebula, 0, 0, w, h)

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
        nextMeteorAt = now + 4000 + Math.random() * 5000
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
  }, [])

  return <canvas ref={ref} className="starfield" aria-hidden="true" />
}

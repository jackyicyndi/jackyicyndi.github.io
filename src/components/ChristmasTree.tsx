import { useEffect, useRef } from 'react'

type Props = {
  albums: string[]
}

// 1+2+3+4+5+6 = 21 个盒子，按树形分六排
const ROWS = 6

type Pos = { x: number; y: number; rot: number }

export default function ChristmasTree({ albums }: Props) {
  const stageRef = useRef<HTMLDivElement>(null)
  const treeCanvasRef = useRef<HTMLCanvasElement>(null)
  const lightsCanvasRef = useRef<HTMLCanvasElement>(null)
  const caseRefs = useRef<(HTMLDivElement | null)[]>([])
  const rafRef = useRef(0)

  useEffect(() => {
    const stage = stageRef.current
    const treeCanvas = treeCanvasRef.current
    const lightsCanvas = lightsCanvasRef.current
    if (!stage || !treeCanvas || !lightsCanvas) return

    const treeCtx = treeCanvas.getContext('2d')
    const lightsCtx = lightsCanvas.getContext('2d')
    if (!treeCtx || !lightsCtx) return

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    let running = true
    let geo = { W: 0, H: 0, top: 0, treeH: 0, treeW: 0, caseW: 0 }
    let lights: { x: number; y: number; r: number; phase: number; speed: number; color: string }[] = []
    let positions: Pos[] = []

    const drawTree = (positionsForStrings: Pos[]) => {
      const { W, H, top, treeH, treeW, caseW } = geo
      treeCanvas.width = Math.round(W * dpr)
      treeCanvas.height = Math.round(H * dpr)
      treeCtx.setTransform(dpr, 0, 0, dpr, 0, 0)
      treeCtx.clearRect(0, 0, W, H)

      const cx = W / 2
      const bottom = top + treeH

      // 树后的一层冷光，让树从黑底里浮出来
      const glow = treeCtx.createRadialGradient(cx, top + treeH * 0.55, 0, cx, top + treeH * 0.55, treeH * 0.62)
      glow.addColorStop(0, 'rgba(90, 150, 170, 0.16)')
      glow.addColorStop(0.5, 'rgba(60, 110, 150, 0.07)')
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)')
      treeCtx.fillStyle = glow
      treeCtx.fillRect(0, 0, W, H)

      // 树干
      const trunkW = treeW * 0.12
      const trunkH = treeH * 0.07
      const trunkGrad = treeCtx.createLinearGradient(0, bottom - trunkH, 0, bottom + trunkH * 1.4)
      trunkGrad.addColorStop(0, '#3a2a1c')
      trunkGrad.addColorStop(1, '#1a130c')
      treeCtx.fillStyle = trunkGrad
      treeCtx.fillRect(cx - trunkW / 2, bottom - trunkH, trunkW, trunkH * 2.4)

      // 松针粒子
      const count = 4800
      for (let i = 0; i < count; i++) {
        const t = Math.sqrt(Math.random()) // 面积均匀
        const half = (treeW / 2) * t * 0.97
        const x = cx + (Math.random() * 2 - 1) * half
        const y = top + t * treeH

        const r = Math.random()
        if (r < 0.08) {
          // 少量暖白 / 金色小灯
          treeCtx.fillStyle = r < 0.03 ? 'rgba(255, 224, 150, 0.85)' : 'rgba(210, 235, 255, 0.6)'
        } else {
          const hue = 155 + Math.random() * 30
          const light = 32 + Math.random() * 28
          treeCtx.fillStyle = `hsla(${hue}, 62%, ${light}%, ${0.35 + Math.random() * 0.5})`
        }
        treeCtx.beginPath()
        treeCtx.arc(x, y, 0.55 + Math.random() * 1.35, 0, Math.PI * 2)
        treeCtx.fill()
      }

      // 树顶星
      const starR = treeW * 0.075
      const starGrad = treeCtx.createRadialGradient(cx, top - starR * 0.4, 0, cx, top - starR * 0.4, starR * 2.6)
      starGrad.addColorStop(0, 'rgba(255, 236, 180, 0.75)')
      starGrad.addColorStop(0.45, 'rgba(255, 210, 120, 0.25)')
      starGrad.addColorStop(1, 'rgba(255, 200, 100, 0)')
      treeCtx.fillStyle = starGrad
      treeCtx.fillRect(cx - starR * 2.6, top - starR * 3, starR * 5.2, starR * 5.2)

      treeCtx.beginPath()
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI / 4) * i - Math.PI / 2
        const rr = i % 2 === 0 ? starR : starR * 0.3
        const px = cx + Math.cos(a) * rr
        const py = top - starR * 0.4 + Math.sin(a) * rr
        if (i === 0) treeCtx.moveTo(px, py)
        else treeCtx.lineTo(px, py)
      }
      treeCtx.closePath()
      treeCtx.fillStyle = '#ffedb8'
      treeCtx.fill()

      // 每只盒子顶上垂下一根细线，像挂在树上
      treeCtx.strokeStyle = 'rgba(255, 255, 255, 0.22)'
      treeCtx.lineWidth = 1
      for (const p of positionsForStrings) {
        treeCtx.beginPath()
        treeCtx.moveTo(p.x, p.y - 26)
        treeCtx.lineTo(p.x, p.y)
        treeCtx.stroke()
      }

      // 闪烁灯点（交给另一张 canvas 逐帧画）
      lights = Array.from({ length: 90 }, () => {
        const t = 0.06 + Math.random() * 0.88
        const half = (treeW / 2) * t * 0.92
        const colors = ['255, 226, 150', '255, 255, 255', '200, 235, 255', '255, 190, 120']
        return {
          x: cx + (Math.random() * 2 - 1) * half,
          y: top + t * treeH,
          r: 1 + Math.random() * 1.6,
          phase: Math.random() * Math.PI * 2,
          speed: 0.8 + Math.random() * 1.8,
          color: colors[Math.floor(Math.random() * colors.length)],
        }
      })
      void caseW
    }

    const layout = () => {
      const rect = stage.getBoundingClientRect()
      const W = rect.width
      const H = rect.height
      const treeH = Math.min(H * 0.9, W * 1.5)
      const treeW = treeH * 0.62
      const top = (H - treeH) / 2 + H * 0.02
      const caseW = Math.max(38, Math.min(64, treeW * 0.105))
      geo = { W, H, top, treeH, treeW, caseW }

      positions = []
      let i = 0
      for (let r = 0; r < ROWS; r++) {
        const k = r + 1
        const t = 0.27 + r * 0.118
        const y = top + t * treeH
        const half = (treeW / 2) * t * 0.9
        for (let j = 0; j < k; j++) {
          const frac = k === 1 ? 0 : (j / (k - 1)) * 2 - 1
          const x = W / 2 + frac * half
          const rot = (((i * 37) % 11) - 5) * 0.85
          positions.push({ x, y, rot })
          i++
        }
      }

      positions.forEach((p, idx) => {
        const node = caseRefs.current[idx]
        if (!node) return
        node.style.setProperty('--u', `${caseW / 100}px`)
        node.style.transform = `translate3d(${(p.x - caseW / 2).toFixed(1)}px, ${p.y.toFixed(1)}px, 0) rotate(${p.rot}deg)`
      })

      drawTree(positions)
      lightsCanvas.width = Math.round(W * dpr)
      lightsCanvas.height = Math.round(H * dpr)
      lightsCtx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    layout()

    // 闪烁灯动画
    let prev = performance.now()
    const frame = (now: number) => {
      if (!running) return
      const dt = Math.min((now - prev) / 1000, 0.05)
      prev = now
      const time = now / 1000
      void dt
      const { W, H } = geo
      lightsCtx.clearRect(0, 0, W, H)
      lightsCtx.globalCompositeOperation = 'lighter'
      for (const l of lights) {
        const alpha = 0.35 + 0.65 * Math.abs(Math.sin(time * l.speed + l.phase))
        lightsCtx.fillStyle = `rgba(${l.color}, ${alpha.toFixed(3)})`
        lightsCtx.beginPath()
        lightsCtx.arc(l.x, l.y, l.r, 0, Math.PI * 2)
        lightsCtx.fill()
      }
      lightsCtx.globalCompositeOperation = 'source-over'
      rafRef.current = requestAnimationFrame(frame)
    }
    rafRef.current = requestAnimationFrame(frame)

    // 只在树这一页可见时才跑动画
    const io = new IntersectionObserver(
      (entries) => {
        running = entries[0].isIntersecting
        if (running) {
          prev = performance.now()
          rafRef.current = requestAnimationFrame(frame)
        } else {
          cancelAnimationFrame(rafRef.current)
        }
      },
      { threshold: 0.05 },
    )
    io.observe(stage)

    const onResize = () => layout()
    window.addEventListener('resize', onResize)

    return () => {
      running = false
      cancelAnimationFrame(rafRef.current)
      io.disconnect()
      window.removeEventListener('resize', onResize)
    }
  }, [albums])

  // 拖动：每个盒子单独绑定，松手后停在原地
  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    const cleanups: (() => void)[] = []

    albums.forEach((_, idx) => {
      const node = caseRefs.current[idx]
      if (!node) return

      let drag: { grabX: number; grabY: number; startX: number; startY: number; curX: number; curY: number; curRot: number } | null = null

      const onDown = (e: PointerEvent) => {
        e.preventDefault()
        node.setPointerCapture(e.pointerId)
        const nodeRect = node.getBoundingClientRect()
        drag = {
          grabX: e.clientX - nodeRect.left,
          grabY: e.clientY - nodeRect.top,
          startX: nodeRect.left,
          startY: nodeRect.top,
          curX: nodeRect.left,
          curY: nodeRect.top,
          curRot: 0,
        }
        node.classList.add('dragging')
        node.style.zIndex = '50'
      }

      const onMove = (e: PointerEvent) => {
        if (!drag) return
        const stageRect = stage.getBoundingClientRect()
        const x = e.clientX - stageRect.left - drag.grabX
        const y = e.clientY - stageRect.top - drag.grabY
        drag.curX = x
        drag.curY = y
        node.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(0deg)`
      }

      const onUp = () => {
        if (!drag) return
        drag = null
        node.classList.remove('dragging')
        node.style.zIndex = ''
      }

      node.addEventListener('pointerdown', onDown)
      node.addEventListener('pointermove', onMove)
      node.addEventListener('pointerup', onUp)
      node.addEventListener('pointercancel', onUp)

      cleanups.push(() => {
        node.removeEventListener('pointerdown', onDown)
        node.removeEventListener('pointermove', onMove)
        node.removeEventListener('pointerup', onUp)
        node.removeEventListener('pointercancel', onUp)
      })
    })

    return () => cleanups.forEach((fn) => fn())
  }, [albums])

  return (
    <div className="tree-stage" ref={stageRef}>
      <canvas className="tree-canvas" ref={treeCanvasRef} aria-hidden="true" />
      <canvas className="tree-lights" ref={lightsCanvasRef} aria-hidden="true" />
      {albums.map((src, i) => (
        <div
          key={src + i}
          className="tapeCase"
          ref={(el) => {
            caseRefs.current[i] = el
          }}
        >
          <div className="tapeCase-cover" style={{ backgroundImage: `url(${src})` }}>
            <div className="tapeCase-spine">
              <span className="tapeCase-name">SIDE A</span>
              <span className="tapeCase-meta">{String(i + 1).padStart(2, '0')}</span>
            </div>
          </div>
          <div className="tapeCase-hinge" />
        </div>
      ))}
    </div>
  )
}

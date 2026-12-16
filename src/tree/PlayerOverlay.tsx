import { useCallback, useEffect, useRef, useState } from 'react'
import ParticleBoombox from './boombox/ParticleBoombox'
import ParticleKeys from './boombox/ParticleKeys'

// 音频还没接入，先用占位时长让画面里的进度、±15s/±60s、播完自动暂停先能看
const PLACEHOLDER_DURATION = 180

function formatTime(seconds: number) {
  const s = Math.max(0, Math.floor(seconds))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

interface PlayerOverlayProps {
  albumCover: string
  title: string
  onBack: () => void
}

export default function PlayerOverlay({ albumCover, title, onBack }: PlayerOverlayProps) {
  const [playing, setPlaying] = useState(true)
  const [time, setTime] = useState(0)
  const timeRef = useRef(0)
  const rafRef = useRef(0)
  const lastRef = useRef(0)
  const rootRef = useRef<HTMLDivElement>(null)
  const mountRef = useRef(performance.now())

  // 进入播放器后，光粒子从散开状态再聚拢成收录机
  const getGatherProgress = useCallback(() => {
    const t = (performance.now() - mountRef.current) / 1000
    const x = Math.min(1, Math.max(0, t / 1.15))
    return x * x * (3 - 2 * x)
  }, [])

  useEffect(() => {
    if (!playing) return
    lastRef.current = performance.now()
    const tick = (now: number) => {
      const dt = (now - lastRef.current) / 1000
      lastRef.current = now
      const next = Math.min(PLACEHOLDER_DURATION, timeRef.current + dt)
      timeRef.current = next
      setTime(next)
      if (next >= PLACEHOLDER_DURATION) {
        setPlaying(false)
        return
      }
      rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafRef.current)
  }, [playing])

  useEffect(() => {
    const el = rootRef.current
    if (!el) return
    const onWheel = (e: WheelEvent) => e.preventDefault()
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onBack()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onBack])

  const seek = (seconds: number) => {
    const next = Math.max(0, Math.min(PLACEHOLDER_DURATION, seconds))
    timeRef.current = next
    setTime(next)
  }

  const togglePlay = () => {
    if (!playing && timeRef.current >= PLACEHOLDER_DURATION - 0.05) {
      timeRef.current = 0
      setTime(0)
    }
    setPlaying((v) => !v)
  }

  const handleKey = (index: number) => {
    if (index === 0) seek(timeRef.current - 60)
    else if (index === 1) seek(timeRef.current - 15)
    else if (index === 2) togglePlay()
    else if (index === 3) seek(timeRef.current + 15)
    else if (index === 4) seek(timeRef.current + 60)
  }

  const pct = (time / PLACEHOLDER_DURATION) * 100

  return (
    <div className="player-overlay" ref={rootRef}>
      <button type="button" className="player-back" onClick={onBack}>
        ← 返回
      </button>

      <div className="player-head">
        <div className="player-kicker">NOW PLAYING</div>
        <div className="player-title">{title}</div>
      </div>

      <div className="player-stage">
        <ParticleBoombox
          className="player-boombox-canvas"
          getProgress={getGatherProgress}
          albumCover={albumCover}
          value={time / PLACEHOLDER_DURATION}
        />
      </div>

      <div className="player-controls">
        <div className="player-progress-wrap">
          <input
            className="player-progress"
            type="range"
            min={0}
            max={PLACEHOLDER_DURATION}
            step={0.1}
            value={time}
            aria-label="播放进度"
            onChange={(e) => seek(Number(e.target.value))}
            style={{
              background: `linear-gradient(to right, #ffb45c ${pct}%, rgba(0,0,0,0.55) ${pct}%)`,
            }}
          />
          <div className="player-times">
            <span>{formatTime(time)}</span>
            <span>{formatTime(PLACEHOLDER_DURATION)}</span>
          </div>
        </div>

        <ParticleKeys playing={playing} onKey={handleKey} />
      </div>
    </div>
  )
}

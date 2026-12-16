import { useCallback, useEffect, useRef, useState } from 'react'
import ParticleBoombox from './boombox/ParticleBoombox'

// 音频还没接入，先用占位时长让画面里的进度、±15s/±60s、播完自动暂停先能看
const PLACEHOLDER_DURATION = 180

function formatTime(seconds: number) {
  const s = Math.max(0, Math.floor(seconds))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

function SkipIcon({ dir }: { dir: 'back' | 'forward' }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path
        d="M11 5 4 12l7 7V5Zm9 0-7 7 7 7V5Z"
        fill="currentColor"
        transform={dir === 'forward' ? 'translate(24 0) scale(-1 1)' : undefined}
      />
    </svg>
  )
}

function PlayIcon() {
  return (
    <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
      <path d="M8 5v14l11-7L8 5Z" fill="currentColor" />
    </svg>
  )
}

function PauseIcon() {
  return (
    <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
      <path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor" />
    </svg>
  )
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

        <div className="player-buttons">
          <button
            type="button"
            className="player-btn"
            onClick={() => seek(timeRef.current - 60)}
            aria-label="快退 60 秒"
          >
            <SkipIcon dir="back" />
            <span>60s</span>
          </button>
          <button
            type="button"
            className="player-btn"
            onClick={() => seek(timeRef.current - 15)}
            aria-label="快退 15 秒"
          >
            <SkipIcon dir="back" />
            <span>15s</span>
          </button>
          <button
            type="button"
            className="player-btn player-btn-play"
            onClick={togglePlay}
            aria-label={playing ? '暂停' : '播放'}
          >
            {playing ? <PauseIcon /> : <PlayIcon />}
          </button>
          <button
            type="button"
            className="player-btn"
            onClick={() => seek(timeRef.current + 15)}
            aria-label="快进 15 秒"
          >
            <SkipIcon dir="forward" />
            <span>15s</span>
          </button>
          <button
            type="button"
            className="player-btn"
            onClick={() => seek(timeRef.current + 60)}
            aria-label="快进 60 秒"
          >
            <SkipIcon dir="forward" />
            <span>60s</span>
          </button>
        </div>
      </div>
    </div>
  )
}

import { useEffect, useRef, useState } from 'react'
import ParticleBoombox from './boombox/ParticleBoombox'
import ParticleKeys from './boombox/ParticleKeys'
import { LOVE_ALBUM_TRACKS } from './tracks'

const FORMED = () => 1

function formatTime(seconds: number) {
  const s = Math.max(0, Math.floor(seconds))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

interface PlayerOverlayProps {
  albumCover: string
  onBack: () => void
  ready?: boolean
}

export default function PlayerOverlay({ albumCover, onBack, ready = true }: PlayerOverlayProps) {
  const [playing, setPlaying] = useState(true)
  const [time, setTime] = useState(0)
  const [trackIndex, setTrackIndex] = useState(0)
  const timeRef = useRef(0)
  const rafRef = useRef(0)
  const lastRef = useRef(0)
  const rootRef = useRef<HTMLDivElement>(null)
  const track = LOVE_ALBUM_TRACKS[trackIndex]
  const duration = track.duration

  // 音频还没接入：用占位时长模拟推进。一首播完自动下一首，整张播完自动暂停。
  useEffect(() => {
    if (!playing) return
    lastRef.current = performance.now()
    const tick = (now: number) => {
      const dt = (now - lastRef.current) / 1000
      lastRef.current = now
      const next = timeRef.current + dt
      if (next >= duration) {
        if (trackIndex < LOVE_ALBUM_TRACKS.length - 1) {
          timeRef.current = 0
          setTime(0)
          setTrackIndex(trackIndex + 1)
          return
        }
        timeRef.current = duration
        setTime(duration)
        setPlaying(false)
        return
      }
      timeRef.current = next
      setTime(next)
      rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafRef.current)
  }, [playing, trackIndex, duration])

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
    const next = Math.max(0, Math.min(duration, seconds))
    timeRef.current = next
    setTime(next)
  }

  const togglePlay = () => {
    if (!playing && timeRef.current >= duration - 0.05) {
      timeRef.current = 0
      setTime(0)
    }
    setPlaying((v) => !v)
  }

  const selectTrack = (index: number) => {
    const count = LOVE_ALBUM_TRACKS.length
    const next = ((index % count) + count) % count
    timeRef.current = 0
    setTime(0)
    setTrackIndex(next)
  }

  const handleKey = (index: number) => {
    if (index === 0) selectTrack(trackIndex - 1)
    else if (index === 1) seek(timeRef.current - 15)
    else if (index === 2) togglePlay()
    else if (index === 3) seek(timeRef.current + 15)
    else if (index === 4) selectTrack(trackIndex + 1)
  }

  const pct = duration > 0 ? (time / duration) * 100 : 0

  return (
    <div
      className={`player-overlay${ready ? ' is-ready' : ''}`}
      ref={rootRef}
      data-track={trackIndex}
      data-playing={playing}
    >
      <button type="button" className="player-back" onClick={onBack}>
        ← 返回
      </button>

      <div className="player-stage">
        <ParticleBoombox
          className="player-boombox-canvas"
          getProgress={FORMED}
          albumCover={albumCover}
          value={duration > 0 ? time / duration : 0}
        />
      </div>

      <div className="player-controls">
        <div className="player-progress-wrap">
          <input
            className="player-progress"
            type="range"
            min={0}
            max={duration}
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
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        <ParticleKeys playing={playing} onKey={handleKey} />
      </div>
    </div>
  )
}

import { useEffect, useRef, useState } from 'react'
import ParticleBoombox from './boombox/ParticleBoombox'
import ParticleKeys from './boombox/ParticleKeys'
import ParticleFader from './boombox/ParticleFader'
import ParticleProgress from './boombox/ParticleProgress'
import type { Track } from './tracks'

const FORMED = () => 1

function formatTime(seconds: number) {
  const s = Math.max(0, Math.floor(seconds))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

interface PlayerOverlayProps {
  albumCover: string
  tracks: Track[]
  onBack: () => void
  ready?: boolean
}

export default function PlayerOverlay({
  albumCover,
  tracks,
  onBack,
  ready = true,
}: PlayerOverlayProps) {
  const [playing, setPlaying] = useState(true)
  const [time, setTime] = useState(0)
  const [trackIndex, setTrackIndex] = useState(0)
  const [duration, setDuration] = useState(tracks[0]?.duration ?? 0)
  const [volume, setVolume] = useState(1)
  const audioRef = useRef<HTMLAudioElement>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const trackCountRef = useRef(tracks.length)
  trackCountRef.current = tracks.length
  const trackIndexRef = useRef(trackIndex)
  trackIndexRef.current = trackIndex
  const playingRef = useRef(playing)
  playingRef.current = playing
  const durationRef = useRef(duration)
  durationRef.current = duration

  // 音频事件：元数据校准时长；一首播完自动下一首；整张最后一首播完自动暂停
  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return

    const onLoadedMetadata = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration)
      }
    }
    const onEnded = () => {
      const i = trackIndexRef.current
      if (i < trackCountRef.current - 1) {
        setTrackIndex(i + 1)
        setPlaying(true)
      } else {
        setTime(durationRef.current)
        setPlaying(false)
      }
    }
    const onError = () => setPlaying(false)

    audio.addEventListener('loadedmetadata', onLoadedMetadata)
    audio.addEventListener('ended', onEnded)
    audio.addEventListener('error', onError)
    return () => {
      audio.removeEventListener('loadedmetadata', onLoadedMetadata)
      audio.removeEventListener('ended', onEnded)
      audio.removeEventListener('error', onError)
    }
  }, [])

  // 切换曲目：换源、归零；如果处于播放状态就自动播放新曲
  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    let cancelled = false
    const track = tracks[trackIndex]
    if (!track) return
    setTime(0)
    setDuration(track.duration)
    audio.src = track.src
    audio.load()
    if (playingRef.current) {
      const p = audio.play()
      if (p) {
        p.catch((err: unknown) => {
          if (cancelled) return
          if (err instanceof DOMException && err.name === 'AbortError') return
          setPlaying(false)
        })
      }
    }
    return () => {
      cancelled = true
    }
  }, [trackIndex, tracks])

  // 播放时平滑刷新进度
  useEffect(() => {
    let raf = 0
    const tick = () => {
      const audio = audioRef.current
      if (audio && !audio.paused) {
        setTime(audio.currentTime)
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  // 音量推子 → 实际音频音量
  useEffect(() => {
    const audio = audioRef.current
    if (audio) audio.volume = volume
  }, [volume])

  useEffect(() => {
    const el = rootRef.current
    if (!el) return
    const onWheel = (e: WheelEvent) => e.preventDefault()
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [])

  // 离开播放器界面时停止并释放音频
  useEffect(() => {
    const audio = audioRef.current
    return () => {
      if (!audio) return
      audio.pause()
      audio.removeAttribute('src')
      audio.load()
    }
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onBack()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onBack])

  const seek = (seconds: number) => {
    const audio = audioRef.current
    const max = durationRef.current > 0 ? durationRef.current : 0
    const next = Math.max(0, Math.min(max, seconds))
    if (audio) audio.currentTime = next
    setTime(next)
  }

  const togglePlay = () => {
    const audio = audioRef.current
    if (!audio) return
    if (playing) {
      audio.pause()
      setPlaying(false)
    } else {
      if (durationRef.current > 0 && audio.currentTime >= durationRef.current - 0.05) {
        audio.currentTime = 0
        setTime(0)
      }
      setPlaying(true)
      audio.play().catch(() => setPlaying(false))
    }
  }

  const selectTrack = (index: number) => {
    const count = tracks.length
    if (count === 0) return
    const next = ((index % count) + count) % count
    if (next === trackIndexRef.current) {
      const audio = audioRef.current
      if (audio) audio.currentTime = 0
      setTime(0)
      return
    }
    setTrackIndex(next)
  }

  const handleKey = (index: number) => {
    if (index === 0) selectTrack(trackIndex - 1)
    else if (index === 1) seek(time - 15)
    else if (index === 2) togglePlay()
    else if (index === 3) seek(time + 15)
    else if (index === 4) selectTrack(trackIndex + 1)
  }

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
          <div className="player-progress-surface">
            <ParticleProgress progress={duration > 0 ? time / duration : 0} />
            <input
              className="player-progress"
              type="range"
              min={0}
              max={duration > 0 ? duration : 1}
              step={0.1}
              value={Math.min(time, duration > 0 ? duration : 1)}
              aria-label="播放进度"
              aria-valuetext={`${formatTime(time)} / ${formatTime(duration)}`}
              onChange={(e) => seek(Number(e.target.value))}
            />
          </div>
          <div className="player-times">
            <span>{formatTime(time)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        <div className="player-button-row">
          <ParticleKeys playing={playing} onKey={handleKey} />
          <ParticleFader value={volume} onChange={setVolume} disabled={!ready} />
        </div>
      </div>

      <audio ref={audioRef} preload="auto" />
    </div>
  )
}

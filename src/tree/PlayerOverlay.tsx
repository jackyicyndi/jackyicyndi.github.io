import { useEffect, useRef, useState } from 'react'
import ParticleBoombox from './boombox/ParticleBoombox'
import ParticleKeys from './boombox/ParticleKeys'
import ParticleFader from './boombox/ParticleFader'
import ParticleProgress from './boombox/ParticleProgress'
import TrackSwitcher from './TrackSwitcher'
import type { Track } from './tracks'
import { extractDominantColor, type RGB } from '../lib/albumColor'
import { auroraPlayback } from '../lib/auroraPlayback'
import { ensurePlaybackEngine } from './audioWarmup'

const FORMED = () => 1

function formatTime(seconds: number) {
  const s = Math.max(0, Math.floor(seconds))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

interface PlayerOverlayProps {
  albumTitle: string
  albumCover: string
  albumTape: string
  tracks: Track[]
  onBack: () => void
  ready?: boolean
}

export default function PlayerOverlay({
  albumTitle,
  albumCover,
  albumTape,
  tracks,
  onBack,
  ready = true,
}: PlayerOverlayProps) {
  const [playing, setPlaying] = useState(true)
  const [audioLoading, setAudioLoading] = useState(true)
  const [time, setTime] = useState(0)
  const [trackIndex, setTrackIndex] = useState(0)
  const [browseIndex, setBrowseIndex] = useState(0)
  const [duration, setDuration] = useState(tracks[0]?.duration ?? 0)
  const [volume, setVolume] = useState(0.2)
  const [albumColor, setAlbumColor] = useState<RGB | null>(null)
  const [engine] = useState(() => ensurePlaybackEngine())
  const audioRef = useRef<HTMLAudioElement | null>(engine?.audio ?? null)
  const rootRef = useRef<HTMLDivElement>(null)
  const trackCountRef = useRef(tracks.length)
  trackCountRef.current = tracks.length
  const trackIndexRef = useRef(trackIndex)
  trackIndexRef.current = trackIndex
  const browseIndexRef = useRef(browseIndex)
  browseIndexRef.current = browseIndex
  const playingRef = useRef(playing)
  playingRef.current = playing
  const durationRef = useRef(duration)
  durationRef.current = duration
  const albumColorRef = useRef<RGB | null>(null)
  albumColorRef.current = albumColor
  const pulseRef = useRef(0)
  const spectrumRef = useRef<Uint8Array<ArrayBuffer> | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(engine?.analyser ?? null)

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
        if (browseIndexRef.current === i) setBrowseIndex(i + 1)
      } else {
        setTime(durationRef.current)
        setPlaying(false)
      }
    }
    const onLoadStart = () => setAudioLoading(true)
    const onCanPlay = () => setAudioLoading(false)
    const onWaiting = () => setAudioLoading(true)
    const onPlaying = () => setAudioLoading(false)
    const onError = () => {
      setAudioLoading(false)
      setPlaying(false)
    }

    audio.addEventListener('loadedmetadata', onLoadedMetadata)
    audio.addEventListener('ended', onEnded)
    audio.addEventListener('loadstart', onLoadStart)
    audio.addEventListener('canplay', onCanPlay)
    audio.addEventListener('waiting', onWaiting)
    audio.addEventListener('stalled', onWaiting)
    audio.addEventListener('playing', onPlaying)
    audio.addEventListener('error', onError)
    return () => {
      audio.removeEventListener('loadedmetadata', onLoadedMetadata)
      audio.removeEventListener('ended', onEnded)
      audio.removeEventListener('loadstart', onLoadStart)
      audio.removeEventListener('canplay', onCanPlay)
      audio.removeEventListener('waiting', onWaiting)
      audio.removeEventListener('stalled', onWaiting)
      audio.removeEventListener('playing', onPlaying)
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
    setAudioLoading(true)
    setDuration(track.duration)
    const nextSrc = new URL(track.src, window.location.href).href
    if (audio.src !== nextSrc) {
      audio.src = track.src
      audio.load()
    } else if (audio.currentTime > 0) {
      audio.currentTime = 0
    }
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
    let cancelled = false
    extractDominantColor(albumCover).then((color) => {
      if (!cancelled) setAlbumColor(color)
    })
    return () => {
      cancelled = true
    }
  }, [albumCover])

  // 复用已预热好的 Web Audio 分析器；上下文在第一次播放/选择专辑时就已创建。
  useEffect(() => {
    const audio = audioRef.current
    if (!audio || !engine) return
    analyserRef.current = engine.analyser
    const resume = () => {
      if (engine.ctx.state !== 'running') engine.ctx.resume().catch(() => {})
    }
    resume()
    audio.addEventListener('play', resume)
    audio.addEventListener('playing', resume)

    return () => {
      audio.removeEventListener('play', resume)
      audio.removeEventListener('playing', resume)
    }
  }, [engine])

  // 播放时平滑刷新进度，同时读取音频电平与频谱（VU 表、进度条节拍）。
  useEffect(() => {
    let raf = 0
    let freqData: Uint8Array<ArrayBuffer> | null = null
    let waveData: Uint8Array<ArrayBuffer> | null = null
    let prevFreq: Uint8Array<ArrayBuffer> | null = null
    let lastNow = 0
    let beatEnvelope = 0
    const tick = (now: number) => {
      const dt = lastNow > 0 ? Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000)) : 1 / 60
      lastNow = now
      const audio = audioRef.current
      const analyser = analyserRef.current
      const isPlaying = !!audio && !audio.paused
      if (audio && isPlaying) {
        setTime(audio.currentTime)
      }

      let targetPulse = 0
      let beatTarget = 0
      if (isPlaying && analyser) {
        if (!freqData || freqData.length !== analyser.frequencyBinCount) {
          freqData = new Uint8Array(analyser.frequencyBinCount)
          spectrumRef.current = freqData
        }
        if (!waveData || waveData.length !== analyser.fftSize) {
          waveData = new Uint8Array(analyser.fftSize)
        }
        if (!prevFreq || prevFreq.length !== freqData.length) {
          prevFreq = new Uint8Array(freqData.length)
        }
        analyser.getByteFrequencyData(freqData)
        analyser.getByteTimeDomainData(waveData)

        // 频谱通量只取正向增量，衡量这一帧比上一帧“多出来”的能量。
        // 按 60fps 归一化，避免高刷新率屏幕让增量变小。
        let flux = 0
        for (let i = 1; i < freqData.length; i++) {
          const diff = freqData[i] - prevFreq[i]
          if (diff > 0) flux += diff * (i < 8 ? 1.6 : 1)
        }
        flux /= (freqData.length - 1) * 255
        flux *= Math.min(2.5, 1 / 60 / dt)
        prevFreq.set(freqData)

        let sumSquares = 0
        for (let i = 0; i < waveData.length; i++) {
          const v = (waveData[i] - 128) / 128
          sumSquares += v * v
        }
        const rms = Math.sqrt(sumSquares / waveData.length)
        const db = 20 * Math.log10(Math.max(rms, 0.0001))
        const level = Math.min(1, Math.max(0, (db + 48) / 42))
        const onset = 1 - Math.exp(-Math.max(0, flux - 0.012) * 9)
        targetPulse = Math.min(1, level * 0.72 + onset * 0.48)
        beatTarget = Math.min(1, onset * 1.25)
      } else if (prevFreq) {
        prevFreq.fill(0)
      }

      const prev = pulseRef.current
      const rate = 1 - Math.exp(-dt * (targetPulse > prev ? 22 : 5.5))
      const pulse = prev + (targetPulse - prev) * rate
      pulseRef.current = pulse
      // 极光光斑单独用节拍包络，不用 VU 的整体响度：副歌持续大声时也能随鼓点跳动。
      const beatRate = 1 - Math.exp(-dt * (beatTarget > beatEnvelope ? 90 : 4.2))
      beatEnvelope += (beatTarget - beatEnvelope) * beatRate
      auroraPlayback.active = playingRef.current && isPlaying
      auroraPlayback.clustered = true
      auroraPlayback.color = albumColorRef.current
      auroraPlayback.pulse = beatEnvelope
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      pulseRef.current = 0
      spectrumRef.current = null
      auroraPlayback.active = false
      auroraPlayback.clustered = false
      auroraPlayback.color = null
      auroraPlayback.pulse = 0
    }
  }, [])

  // 音量推子 → 输出增益；分析器在增益之前，因此开大音量不会改变跳动幅度。
  useEffect(() => {
    if (engine) {
      engine.gain.gain.value = volume
    } else if (audioRef.current) {
      audioRef.current.volume = volume
    }
  }, [volume, engine])

  useEffect(() => {
    const el = rootRef.current
    if (!el) return
    const onWheel = (e: WheelEvent) => e.preventDefault()
    const onPointerDown = () => {
      if (engine && engine.ctx.state !== 'running') engine.ctx.resume().catch(() => {})
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    el.addEventListener('pointerdown', onPointerDown)
    return () => {
      el.removeEventListener('wheel', onWheel)
      el.removeEventListener('pointerdown', onPointerDown)
    }
  }, [engine])

  // 离开播放器界面时停止音频；保留已缓冲的 src，下一次开同一张专辑可立即继续。
  useEffect(() => {
    const audio = audioRef.current
    return () => {
      if (!audio) return
      audio.pause()
      if (audio.currentTime > 0) audio.currentTime = 0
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
      if (engine && engine.ctx.state !== 'running') engine.ctx.resume().catch(() => {})
      setPlaying(true)
      audio.play().catch(() => setPlaying(false))
    }
  }

  const selectTrack = (index: number) => {
    const count = tracks.length
    if (count === 0) return
    const next = ((index % count) + count) % count
    setBrowseIndex(next)
    if (next === trackIndexRef.current) {
      const audio = audioRef.current
      if (audio) audio.currentTime = 0
      setTime(0)
      return
    }
    setTrackIndex(next)
  }

  // 点击下方歌名栏：切到该曲并播放；点击正在播放的歌则只把它移回中间/继续播放
  const playFromList = (index: number) => {
    const count = tracks.length
    if (count === 0) return
    const next = Math.max(0, Math.min(count - 1, index))
    setBrowseIndex(next)
    if (next !== trackIndexRef.current) {
      setTrackIndex(next)
      setPlaying(true)
      return
    }
    const audio = audioRef.current
    if (!audio || playingRef.current) return
    if (engine && engine.ctx.state !== 'running') engine.ctx.resume().catch(() => {})
    if (durationRef.current > 0 && audio.currentTime >= durationRef.current - 0.05) {
      audio.currentTime = 0
      setTime(0)
    }
    setPlaying(true)
    audio.play().catch(() => setPlaying(false))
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
          albumTape={albumTape}
          tint={albumColor}
          getAudioLevel={() => pulseRef.current}
        />
      </div>

      <div className="player-controls">
        <div className="player-progress-wrap">
          <div className="player-progress-surface">
            <ParticleProgress
              progress={duration > 0 ? time / duration : 0}
              getPulse={() => pulseRef.current}
              getSpectrum={() => spectrumRef.current}
            />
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
            {playing && audioLoading && (
              <span className="player-buffering" role="status" aria-live="polite">
                音频载入中…
              </span>
            )}
          </div>
        </div>

        <div className="player-button-row">
          <div className="player-button-stack">
            <ParticleKeys playing={playing} onKey={handleKey} />
            <TrackSwitcher
              albumTitle={albumTitle}
              tracks={tracks}
              currentIndex={trackIndex}
              focusIndex={browseIndex}
              onFocusChange={setBrowseIndex}
              onPlay={playFromList}
            />
          </div>
          <ParticleFader value={volume} onChange={setVolume} disabled={!ready} />
        </div>
      </div>

    </div>
  )
}

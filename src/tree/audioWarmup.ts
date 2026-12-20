import { getAlbumTracks } from './tracks'

export interface PlaybackAudioEngine {
  audio: HTMLAudioElement
  ctx: AudioContext
  analyser: AnalyserNode
  gain: GainNode
}

type EngineWindow = Window & { __cyndiPlaybackEngine?: PlaybackAudioEngine | null }

let engine: PlaybackAudioEngine | null = null
let sharedContext: AudioContext | null = null

function createAudioContext(): AudioContext | null {
  if (sharedContext && sharedContext.state !== 'closed') return sharedContext
  if (typeof window === 'undefined') return null
  const AudioCtor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AudioCtor) return null
  try {
    sharedContext = new AudioCtor()
  } catch {
    return null
  }
  return sharedContext
}

// 只创建一个 Audio 元素和一套 AudioContext → Analyser → Gain 链路：
// 开盒时提前加载第一首，打开播放器时直接复用，避免二次下载和重建音频上下文。
// 挂在 window 上只是为了防止 Vite HMR 重新执行模块后出现重复的 Audio 元素。
export function ensurePlaybackEngine(): PlaybackAudioEngine | null {
  if (engine && engine.ctx.state !== 'closed' && engine.audio.isConnected) return engine
  if (typeof window === 'undefined') return null
  const persisted = (window as EngineWindow).__cyndiPlaybackEngine
  if (persisted && persisted.ctx.state !== 'closed' && persisted.audio.isConnected) {
    engine = persisted
    return engine
  }
  const ctx = createAudioContext()
  if (!ctx) return null

  const audio = new Audio()
  audio.preload = 'auto'
  audio.volume = 1
  audio.setAttribute('aria-hidden', 'true')
  audio.style.display = 'none'
  document.body.appendChild(audio)

  try {
    const source = ctx.createMediaElementSource(audio)
    const analyser = ctx.createAnalyser()
    analyser.fftSize = 256
    analyser.smoothingTimeConstant = 0.72
    const gain = ctx.createGain()
    gain.gain.value = 0.2
    source.connect(analyser)
    analyser.connect(gain)
    gain.connect(ctx.destination)
    engine = { audio, ctx, analyser, gain }
    ;(window as EngineWindow).__cyndiPlaybackEngine = engine
    return engine
  } catch {
    audio.remove()
    return null
  }
}

// 只预热当前选中的专辑第一首，不预载其他音轨。
export function preloadAlbumAudio(albumIndex: number) {
  const current = ensurePlaybackEngine()
  if (!current) return
  const firstTrack = getAlbumTracks(albumIndex)?.[0]
  if (!firstTrack) return
  const nextSrc = new URL(firstTrack.src, window.location.href).href
  if (current.audio.src !== nextSrc) {
    current.audio.src = firstTrack.src
    current.audio.load()
  }
}

export function warmPlaybackAudio(albumIndex: number) {
  const current = ensurePlaybackEngine()
  if (!current) return
  preloadAlbumAudio(albumIndex)
  if (current.ctx.state === 'suspended') current.ctx.resume().catch(() => {})
}

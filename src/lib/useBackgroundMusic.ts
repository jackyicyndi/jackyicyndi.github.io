import { useCallback, useEffect, useRef, useState } from 'react'
import { BGM_URL, BGM_VOLUME, PLAYER_CLOSE_EVENT, PLAYER_OPEN_EVENT } from './bgm'

const UNLOCK_EVENTS: Array<{ type: keyof WindowEventMap; capture?: boolean }> = [
  { type: 'pointerdown' },
  { type: 'touchstart' },
  { type: 'touchend' },
  { type: 'keydown' },
  { type: 'wheel' },
  { type: 'scroll', capture: true },
]

/**
 * 入场 BGM 控制器：
 * - 进入页面尝试自动播放；被浏览器拦截时等首次交互；
 * - 左上角按钮可关闭/重新开启；
 * - 进入播放器页自动关闭（之后按钮显示“开启 BGM”，不会自动恢复）。
 */
export function useBackgroundMusic() {
  const [enabled, setEnabled] = useState(true)
  const [playerOpen, setPlayerOpen] = useState(false)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const enabledRef = useRef(true)
  const playerOpenRef = useRef(false)
  const startingRef = useRef(false)
  const attemptIdRef = useRef(0)
  const unlockCleanupRef = useRef<(() => void) | null>(null)

  const removeUnlockListeners = useCallback(() => {
    unlockCleanupRef.current?.()
    unlockCleanupRef.current = null
  }, [])

  const attemptPlay = useCallback(() => {
    const audio = audioRef.current
    if (!audio || !enabledRef.current || playerOpenRef.current) return
    if (!audio.paused || startingRef.current) return
    startingRef.current = true
    const attemptId = ++attemptIdRef.current
    const playPromise = audio.play()
    playPromise.then(
      () => {
        if (audioRef.current !== audio || attemptIdRef.current !== attemptId) return
        startingRef.current = false
        removeUnlockListeners()
      },
      () => {
        if (audioRef.current !== audio || attemptIdRef.current !== attemptId) return
        startingRef.current = false
      },
    )
  }, [removeUnlockListeners])

  const installUnlockListeners = useCallback(() => {
    if (unlockCleanupRef.current) return
    const unlock = () => attemptPlay()
    for (const event of UNLOCK_EVENTS) {
      window.addEventListener(event.type, unlock, {
        passive: true,
        capture: event.capture ?? false,
      })
    }
    unlockCleanupRef.current = () => {
      for (const event of UNLOCK_EVENTS) {
        window.removeEventListener(event.type, unlock, event.capture ?? false)
      }
    }
  }, [attemptPlay])

  useEffect(() => {
    const audio = new Audio(BGM_URL)
    audio.loop = true
    audio.preload = 'auto'
    audio.volume = BGM_VOLUME
    audioRef.current = audio
    enabledRef.current = true
    playerOpenRef.current = false
    startingRef.current = false
    setEnabled(true)
    setPlayerOpen(false)

    const onPlayerOpen = () => {
      playerOpenRef.current = true
      setPlayerOpen(true)
      enabledRef.current = false
      setEnabled(false)
      startingRef.current = false
      attemptIdRef.current += 1
      removeUnlockListeners()
      audio.pause()
    }
    const onPlayerClose = () => {
      playerOpenRef.current = false
      setPlayerOpen(false)
    }

    window.addEventListener(PLAYER_OPEN_EVENT, onPlayerOpen)
    window.addEventListener(PLAYER_CLOSE_EVENT, onPlayerClose)
    installUnlockListeners()
    attemptPlay()

    return () => {
      window.removeEventListener(PLAYER_OPEN_EVENT, onPlayerOpen)
      window.removeEventListener(PLAYER_CLOSE_EVENT, onPlayerClose)
      removeUnlockListeners()
      attemptIdRef.current += 1
      startingRef.current = false
      audio.pause()
      audio.removeAttribute('src')
      audio.load()
      audioRef.current = null
    }
  }, [attemptPlay, installUnlockListeners, removeUnlockListeners])

  const toggle = useCallback(() => {
    const audio = audioRef.current
    if (!audio) return
    const next = !enabledRef.current
    enabledRef.current = next
    setEnabled(next)
    if (!next) {
      attemptIdRef.current += 1
      startingRef.current = false
      removeUnlockListeners()
      audio.pause()
      return
    }
    if (playerOpenRef.current) return
    attemptPlay()
    installUnlockListeners()
  }, [attemptPlay, installUnlockListeners, removeUnlockListeners])

  return { enabled, playerOpen, toggle }
}

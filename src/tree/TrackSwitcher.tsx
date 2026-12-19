import { useEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import type { Track } from './tracks'

interface TrackSwitcherProps {
  albumTitle: string
  tracks: Track[]
  currentIndex: number
  focusIndex: number
  onFocusChange: (index: number) => void
  onPlay: (index: number) => void
}

interface DragState {
  pointerId: number
  startX: number
  startY: number
  captured: boolean
}

/**
 * 播放器下方的专辑名 + 三首歌名切换栏。
 * 拖动只改变中间浏览位置，不切歌；点击任意歌名才播放。
 */
export default function TrackSwitcher({
  albumTitle,
  tracks,
  currentIndex,
  focusIndex,
  onFocusChange,
  onPlay,
}: TrackSwitcherProps) {
  const viewportRef = useRef<HTMLDivElement>(null)
  const [viewportWidth, setViewportWidth] = useState(0)
  const [dragOffset, setDragOffset] = useState(0)
  const [dragging, setDragging] = useState(false)
  const dragOffsetRef = useRef(0)
  const dragRef = useRef<DragState | null>(null)
  const suppressClickRef = useRef(false)
  const suppressResetTimerRef = useRef<number | null>(null)

  useEffect(() => {
    const el = viewportRef.current
    if (!el) return
    const measure = () => setViewportWidth(el.getBoundingClientRect().width)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    return () => {
      if (suppressResetTimerRef.current !== null) {
        window.clearTimeout(suppressResetTimerRef.current)
      }
    }
  }, [])

  const slotWidth = viewportWidth / 3
  const railOffset = slotWidth > 0
    ? viewportWidth / 2 - slotWidth / 2 - focusIndex * slotWidth + dragOffset
    : 0

  const releaseCapture = (e: ReactPointerEvent<HTMLDivElement>) => {
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId)
      }
    } catch {
      // 忽略浏览器未支持 pointer capture 的情况
    }
  }

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      captured: false,
    }
  }

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== e.pointerId) return
    const dx = e.clientX - drag.startX
    const dy = e.clientY - drag.startY

    if (!drag.captured) {
      if (Math.abs(dx) < 6 || Math.abs(dx) <= Math.abs(dy)) return
      drag.captured = true
      suppressClickRef.current = true
      setDragging(true)
      try {
        e.currentTarget.setPointerCapture(e.pointerId)
      } catch {
        // 忽略
      }
    }

    e.preventDefault()
    dragOffsetRef.current = dx
    setDragOffset(dx)
  }

  const finishDrag = (
    e: ReactPointerEvent<HTMLDivElement>,
    cancelled = false,
  ) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== e.pointerId) return
    dragRef.current = null

    if (drag.captured) {
      releaseCapture(e)
      if (!cancelled && slotWidth > 0) {
        const target = Math.max(
          0,
          Math.min(tracks.length - 1, Math.round(focusIndex - dragOffsetRef.current / slotWidth)),
        )
        if (target !== focusIndex) onFocusChange(target)
      }
      dragOffsetRef.current = 0
      setDragOffset(0)
      setDragging(false)
      if (suppressResetTimerRef.current !== null) {
        window.clearTimeout(suppressResetTimerRef.current)
      }
      suppressResetTimerRef.current = window.setTimeout(() => {
        suppressClickRef.current = false
        suppressResetTimerRef.current = null
      }, 80)
    } else {
      suppressClickRef.current = false
    }
  }

  const handleClick = (index: number) => {
    if (suppressClickRef.current) return
    onPlay(index)
  }

  return (
    <div className="player-track-panel">
      <div className="player-album-name" aria-label={`專輯：${albumTitle}`}>
        {albumTitle}
      </div>
      <div
        ref={viewportRef}
        className={`player-track-switcher${dragging ? ' is-dragging' : ''}`}
        role="group"
        aria-label="專輯曲目"
        style={{ visibility: slotWidth > 0 ? 'visible' : 'hidden' }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={(e) => finishDrag(e)}
        onPointerCancel={(e) => finishDrag(e, true)}
      >
        <div
          className="player-track-rail"
          style={{ transform: `translate3d(${railOffset}px, 0, 0)` }}
        >
          {tracks.map((track, index) => {
            const isCurrent = index === currentIndex
            const isFocused = index === focusIndex
            return (
              <button
                key={track.src}
                type="button"
                className={[
                  'player-track-item',
                  isCurrent ? 'is-current' : '',
                  isFocused ? 'is-focused' : '',
                ].filter(Boolean).join(' ')}
                style={{ width: slotWidth }}
                aria-label={track.title}
                aria-current={isCurrent ? 'true' : undefined}
                title={track.title}
                tabIndex={Math.abs(index - focusIndex) <= 1 ? 0 : -1}
                data-track-index={index}
                onClick={() => handleClick(index)}
              >
                {track.title}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'

interface VolumeFaderProps {
  value: number
  onChange: (value: number) => void
  disabled?: boolean
}

const clamp01 = (value: number) => Math.max(0, Math.min(1, value))
const TICKS = Array.from({ length: 11 }, (_, i) => i)

export default function VolumeFader({ value, onChange, disabled = false }: VolumeFaderProps) {
  const travelRef = useRef<HTMLDivElement>(null)
  const draggingRef = useRef(false)
  const [dragging, setDragging] = useState(false)

  const updateFromPointer = (clientY: number) => {
    const travel = travelRef.current
    if (!travel) return
    const rect = travel.getBoundingClientRect()
    if (rect.height <= 0) return
    onChange(clamp01(1 - (clientY - rect.top) / rect.height))
  }

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (disabled) return
    if (event.pointerType === 'mouse' && event.button !== 0) return
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    draggingRef.current = true
    setDragging(true)
    updateFromPointer(event.clientY)
  }

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return
    updateFromPointer(event.clientY)
  }

  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return
    draggingRef.current = false
    setDragging(false)
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return
    let next = value
    switch (event.key) {
      case 'ArrowUp':
      case 'ArrowRight':
        next = value + 0.05
        break
      case 'ArrowDown':
      case 'ArrowLeft':
        next = value - 0.05
        break
      case 'PageUp':
        next = value + 0.1
        break
      case 'PageDown':
        next = value - 0.1
        break
      case 'Home':
        next = 0
        break
      case 'End':
        next = 1
        break
      default:
        return
    }
    event.preventDefault()
    onChange(clamp01(next))
  }

  const percent = Math.round(value * 100)

  return (
    <div
      className={`vol-fader${dragging ? ' is-dragging' : ''}${disabled ? ' is-disabled' : ''}`}
      role="slider"
      aria-label="音量"
      aria-orientation="vertical"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      aria-valuetext={`${percent}%`}
      aria-disabled={disabled || undefined}
      tabIndex={disabled ? -1 : 0}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onLostPointerCapture={() => {
        draggingRef.current = false
        setDragging(false)
      }}
      onKeyDown={handleKeyDown}
    >
      <div className="vol-fader-plate">
        <span className="vol-fader-screw tl" aria-hidden="true" />
        <span className="vol-fader-screw tr" aria-hidden="true" />
        <span className="vol-fader-screw bl" aria-hidden="true" />
        <span className="vol-fader-screw br" aria-hidden="true" />

        <div className="vol-fader-head" aria-hidden="true">
          <span
            className="vol-fader-led"
            style={{
              opacity: 0.28 + value * 0.72,
              boxShadow: `0 0 ${3 + value * 8}px rgba(255, 173, 86, ${0.18 + value * 0.55})`,
            }}
          />
          <span>VOL</span>
        </div>

        <div className="vol-fader-track" aria-hidden="true">
          <div className="vol-fader-ticks">
            {TICKS.map((i) => (
              <span
                key={i}
                className={`vol-fader-tick${i % 5 === 0 ? ' is-major' : ''}`}
                style={{ top: `${i * 10}%` }}
              />
            ))}
          </div>
          <div className="vol-fader-slot">
            <div className="vol-fader-fill" style={{ height: `${value * 100}%` }} />
          </div>
          <div className="vol-fader-travel" ref={travelRef}>
            <div className="vol-fader-cap" style={{ top: `${(1 - value) * 100}%` }}>
              <span className="vol-fader-cap-line" />
            </div>
          </div>
        </div>

        <div className="vol-fader-foot" aria-hidden="true">
          <span className="vol-fader-readout">{percent}</span>
        </div>
      </div>
    </div>
  )
}

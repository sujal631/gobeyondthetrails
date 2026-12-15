'use client'

/* eslint-disable @next/next/no-img-element */
import type { Frame } from '@/lib/framing'
import type { Photo } from './photos'

export type Box = { width: number; height: number }

const unit = (n: number) => Math.max(0, Math.min(1, n))

/**
 * The photo as it is scaled inside its spot, along one side: `size` is the zoomed
 * length of the photo and `room` the length of the spot. `position` (0–100) says
 * which part shows; `at` (0–1) is the point of the photo in the middle.
 */
const toPosition = (at: number, size: number, room: number) => Math.round((size - room > 1 ? unit((at * size - room / 2) / (size - room)) : at) * 100)
const toPoint = (position: number, size: number, room: number) => (size - room > 1 ? (position / 100) * (size - room) + room / 2 : (position / 100) * size) / size

/**
 * Framing a photo in one gesture: tap what matters and it moves to the middle of
 * the spot. Arrow keys do the same for a keyboard.
 */
export function Framer({ photo, box, frame, onChange }: { photo: Photo; box: Box | null; frame: Frame; onChange: (next: Frame) => void }) {
  const w = photo.width || 4
  const h = photo.height || 3
  const spot = box ?? { width: w, height: h }
  const fit = Math.max(spot.width / w, spot.height / h)
  const size = (z: number) => ({ x: w * fit * z, y: h * fit * z })
  const now = size(frame.z)
  const point = { x: toPoint(frame.x, now.x, spot.width), y: toPoint(frame.y, now.y, spot.height) }
  const centre = (x: number, y: number, z = frame.z) => {
    const s = size(z)
    onChange({ x: toPosition(unit(x), s.x, spot.width), y: toPosition(unit(y), s.y, spot.height), z })
  }
  const nudge = (e: React.KeyboardEvent) => {
    const step = { ArrowLeft: [-0.05, 0], ArrowRight: [0.05, 0], ArrowUp: [0, -0.05], ArrowDown: [0, 0.05] }[e.key]
    if (!step) return
    e.preventDefault()
    centre(point.x + step[0], point.y + step[1])
  }
  return (
    <div className="st-framer">
      <p>Tap the most important part of the photo.</p>
      <div className="st-framer-shot">
        <button
          type="button"
          aria-label="Choose what stays in view"
          onClick={(e) => {
            if (!e.detail) return
            const r = e.currentTarget.getBoundingClientRect()
            centre((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height)
          }}
          onKeyDown={nudge}
        >
          <img src={photo.sizes?.card?.url ?? photo.url ?? ''} alt={photo.alt || 'The photo in this spot'} draggable={false} />
          <span style={{ left: `${point.x * 100}%`, top: `${point.y * 100}%` }} aria-hidden />
        </button>
      </div>
      <label className="st-slider">
        <span>
          Zoom <output>{frame.z.toFixed(2)}×</output>
        </span>
        <input type="range" min={1} max={2.5} step={0.05} value={frame.z} onChange={(e) => centre(point.x, point.y, +e.target.value)} />
      </label>
    </div>
  )
}

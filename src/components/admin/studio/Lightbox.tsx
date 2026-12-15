'use client'

/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import { ChevronLeft, ChevronRight, SlidersHorizontal, Trash2, X } from 'lucide-react'
import { Confirm } from '../board/select'
import { cautions } from '../board/cautions'
import type { Photo } from './photos'

/**
 * A dialog puts the cursor in the first box it finds, which opens the keyboard on a phone.
 * Give this to a button instead, so it starts there.
 */
export const startHere = (el: HTMLElement | null) => el?.setAttribute('autofocus', '')

const EASE = 'cubic-bezier(0.32, 0.72, 0, 1)'
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

type Point = { x: number; y: number }
type Zoom = { s: number; x: number; y: number }
type Gesture = { from: Point; at: number; zoom: Zoom; axis: '' | 'x' | 'y' | 'pan' | 'pinch'; spread: number; moved: boolean }

/**
 * One photo, large, over the page, handled like the iPhone's Photos: swipe to the
 * next, swipe down to close, pinch or double-tap to zoom, tap to hide the buttons.
 * With a mouse: arrows and the keyboard step, a click outside the photo closes.
 */
export function Lightbox({
  photos,
  id,
  onShow,
  onClose,
  onDescribe,
  onNearEnd,
  details,
  onUse,
  onDeleted,
  tile,
}: {
  photos: Photo[]
  id: number
  onShow: (photo: Photo) => void
  onClose: () => void
  onDescribe: (photo: Photo, alt: string) => void
  /** Called on reaching the last photo loaded, so more can be fetched. */
  onNearEnd?: () => void
  details?: boolean
  /** Choosing a photo for a spot: offers "Use this photo". */
  onUse?: (photo: Photo) => void
  /** Managing the library: offers Delete. */
  onDeleted?: (ids: number[]) => void
  /** The thumbnail of a photo, so it can grow out of it and shrink back. */
  tile?: (id: number) => Element | null
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const words = useRef<HTMLTextAreaElement>(null)
  const zoom = useRef<Zoom>({ s: 1, x: 0, y: 0 })
  const fingers = useRef(new Map<number, Point>())
  const gesture = useRef<Gesture | null>(null)
  const lastTap = useRef<{ at: number; p: Point; timer: number } | null>(null)
  const leaving = useRef(false)
  const [bare, setBare] = useState(false)
  const [asking, setAsking] = useState(false)
  const at = photos.findIndex((p) => p.id === id)
  const photo = photos[at]

  const current = () => stage.current?.querySelector<HTMLImageElement>('[data-now] img')

  /** Where the photo actually sits inside the stage. */
  const fitted = () => {
    const box = stage.current!.getBoundingClientRect()
    const ratio = (photo.width || 4) / (photo.height || 3)
    const w = Math.min(box.width, box.height * ratio)
    return { box, w, h: w / ratio, cx: box.left + box.width / 2, cy: box.top + box.height / 2 }
  }

  /** The move that would lay the large photo over its thumbnail. */
  const toTile = () => {
    const el = tile?.(id)
    if (!el || !stage.current) return null
    el.scrollIntoView({ block: 'nearest' })
    const r = el.getBoundingClientRect()
    const f = fitted()
    return `translate(${r.left + r.width / 2 - f.cx}px, ${r.top + r.height / 2 - f.cy}px) scale(${Math.max(r.width / f.w, r.height / f.h)})`
  }

  useEffect(() => {
    const d = dialog.current
    if (!d || d.open) return
    d.showModal()
    const from = toTile()
    if (from && !still()) current()?.animate([{ transform: from }, { transform: 'none' }], { duration: 320, easing: EASE })
    // Only on opening.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (at >= 0 && at >= photos.length - 3) onNearEnd?.()
  }, [at, photos.length, onNearEnd])

  if (!photo) return null

  /** What was typed is kept before the photo changes or the window closes. */
  const keep = () => {
    const text = words.current?.value.trim()
    if (text !== undefined) onDescribe(photo, text)
  }

  const draw = () => {
    const img = current()
    const z = zoom.current
    if (img) img.style.transform = z.s === 1 && !z.x && !z.y ? '' : `translate(${z.x}px, ${z.y}px) scale(${z.s})`
  }
  /** Keep a zoomed photo from being dragged past its own edges. */
  const settle = (z: Zoom): Zoom => {
    const { box, w, h } = fitted()
    const s = Math.min(4, Math.max(1, z.s))
    const mx = Math.max(0, (w * s - box.width) / 2)
    const my = Math.max(0, (h * s - box.height) / 2)
    return { s, x: Math.min(mx, Math.max(-mx, z.x)), y: Math.min(my, Math.max(-my, z.y)) }
  }
  const unzoom = () => {
    zoom.current = { s: 1, x: 0, y: 0 }
    stage.current?.querySelectorAll('img').forEach((i) => (i.style.transform = ''))
  }

  const step = (by: number) => {
    const next = photos[at + by]
    if (!next) return
    keep()
    unzoom()
    onShow(next)
  }

  const close = () => {
    const d = dialog.current
    if (!d || leaving.current) return
    const to = toTile()
    const img = current()
    if (!to || !img || still()) return d.close()
    leaving.current = true
    d.dataset.leaving = ''
    img.animate([{ transform: img.style.transform || 'none' }, { transform: to }], { duration: 260, easing: EASE, fill: 'forwards' }).onfinish = () => d.close()
  }

  const points = () => [...fingers.current.values()]
  const middle = (): Point => {
    const p = points()
    return { x: p.reduce((n, f) => n + f.x, 0) / p.length, y: p.reduce((n, f) => n + f.y, 0) / p.length }
  }
  const spread = () => {
    const [a, b] = points()
    return b ? Math.hypot(a.x - b.x, a.y - b.y) : 0
  }
  const dim = (amount: number) => dialog.current?.style.setProperty('--dim', String(amount))

  const down = (e: React.PointerEvent) => {
    if (e.button !== 0 || leaving.current) return
    e.currentTarget.setPointerCapture(e.pointerId)
    fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const two = fingers.current.size > 1
    gesture.current = { from: middle(), at: e.timeStamp, zoom: { ...zoom.current }, axis: two ? 'pinch' : zoom.current.s > 1 ? 'pan' : '', spread: spread(), moved: two }
  }

  const move = (e: React.PointerEvent) => {
    const g = gesture.current
    if (!g || !fingers.current.has(e.pointerId)) return
    fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const m = middle()
    const dx = m.x - g.from.x
    const dy = m.y - g.from.y
    if (!g.moved && Math.hypot(dx, dy) < 8) return
    g.moved = true
    const el = stage.current!
    el.dataset.drag = ''
    if (g.axis === 'pinch') {
      if (fingers.current.size < 2 || !g.spread) return
      // The spot between the fingers stays under them.
      const { cx, cy } = fitted()
      const s = Math.min(5, Math.max(0.8, (g.zoom.s * spread()) / g.spread))
      const k = s / g.zoom.s
      zoom.current = { s, x: m.x - cx - (g.from.x - cx - g.zoom.x) * k, y: m.y - cy - (g.from.y - cy - g.zoom.y) * k }
      return draw()
    }
    if (g.axis === 'pan') {
      zoom.current = settle({ s: g.zoom.s, x: g.zoom.x + dx, y: g.zoom.y + dy })
      return draw()
    }
    g.axis ||= Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'
    if (g.axis === 'x') {
      const end = (dx > 0 && at === 0) || (dx < 0 && at === photos.length - 1)
      el.style.setProperty('--dx', `${end ? dx * 0.3 : dx}px`)
    } else {
      const y = dy > 0 ? dy : dy * 0.2
      const img = current()
      if (img) img.style.transform = `translate(${dx * 0.6}px, ${y}px) scale(${1 - Math.min(Math.max(y, 0), 400) / 900})`
      dim(1 - Math.min(Math.max(y, 0) / 300, 1))
    }
  }

  const up = (e: React.PointerEvent) => {
    const g = gesture.current
    if (!fingers.current.delete(e.pointerId) || !g) return
    // One finger lifted from a pinch: the other carries on moving the photo.
    if (fingers.current.size) {
      gesture.current = { from: middle(), at: e.timeStamp, zoom: (zoom.current = settle(zoom.current)), axis: 'pan', spread: 0, moved: true }
      return draw()
    }
    gesture.current = null
    const el = stage.current!
    delete el.dataset.drag
    const cancelled = e.type === 'pointercancel'
    if (!g.moved) return cancelled ? undefined : tap(e)
    const dx = e.clientX - g.from.x
    const dy = e.clientY - g.from.y
    const fast = e.timeStamp - g.at < 280
    if (g.axis === 'x') {
      el.style.setProperty('--dx', '0px')
      if (!cancelled && (Math.abs(dx) > el.clientWidth / 4 || (fast && Math.abs(dx) > 40))) step(dx < 0 ? 1 : -1)
    } else if (g.axis === 'y') {
      if (!cancelled && (dy > 110 || (fast && dy > 50))) return close()
      dim(1)
      draw()
    } else {
      zoom.current = settle(zoom.current)
      if (zoom.current.s < 1.05) zoom.current = { s: 1, x: 0, y: 0 }
      draw()
    }
  }

  const tap = (e: React.PointerEvent) => {
    const p = { x: e.clientX, y: e.clientY }
    const touch = e.pointerType !== 'mouse'
    const before = lastTap.current
    if (before && e.timeStamp - before.at < 300 && Math.hypot(p.x - before.p.x, p.y - before.p.y) < 40) {
      window.clearTimeout(before.timer)
      lastTap.current = null
      const { cx, cy } = fitted()
      zoom.current = zoom.current.s > 1 ? { s: 1, x: 0, y: 0 } : settle({ s: 2.5, x: (cx - p.x) * 1.5, y: (cy - p.y) * 1.5 })
      return draw()
    }
    const f = fitted()
    const outside = Math.abs(p.x - f.cx) > f.w / 2 || Math.abs(p.y - f.cy) > f.h / 2
    if (!touch && outside && zoom.current.s === 1) return close()
    lastTap.current = { at: e.timeStamp, p, timer: window.setTimeout(() => touch && setBare((b) => !b), 300) }
  }

  const name = photo.filename ?? `Photo ${photo.id}`

  return createPortal(
    <dialog
      ref={dialog}
      className="st-lightbox"
      data-bare={bare}
      aria-label={`Photo ${at + 1} of ${photos.length}`}
      // The windows opened from here report their closing too; only this one's counts.
      onClose={(e) => {
        e.stopPropagation()
        if (e.target !== e.currentTarget) return
        keep()
        onClose()
      }}
      onCancel={(e) => {
        e.stopPropagation()
        if (e.target !== e.currentTarget) return
        e.preventDefault()
        close()
      }}
      onKeyDown={(e) => {
        if (asking || e.target instanceof HTMLTextAreaElement) return
        if (e.key === 'ArrowLeft') step(-1)
        else if (e.key === 'ArrowRight') step(1)
      }}
    >
      <header>
        <button type="button" className="st-lb-close" aria-label="Close" ref={startHere} onClick={close}>
          <X size={22} aria-hidden />
        </button>
        <span>
          <b>
            {at + 1} of {photos.length}
          </b>
          <small>{name}</small>
        </span>
      </header>

      <div className="st-lb-stage" ref={stage} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        {[at - 1, at, at + 1].map((n) => {
          const p = photos[n]
          if (!p) return null
          return (
            <div key={p.id} className="st-lb-slide" data-now={n === at || undefined} style={{ '--i': n - at } as React.CSSProperties} aria-hidden={n !== at}>
              {/* The small copy shows underneath until the large one arrives. */}
              <img draggable={false} src={p.sizes?.hero?.url ?? p.url ?? ''} alt={p.alt || p.filename || 'Photo'} style={{ backgroundImage: p.sizes?.card?.url ? `url("${p.sizes.card.url}")` : undefined }} />
            </div>
          )
        })}
        <button type="button" className="st-lb-prev" aria-label="Previous photo" disabled={at === 0} onPointerDown={(e) => e.stopPropagation()} onClick={() => step(-1)}>
          <ChevronLeft size={24} aria-hidden />
        </button>
        <button type="button" className="st-lb-next" aria-label="Next photo" disabled={at === photos.length - 1} onPointerDown={(e) => e.stopPropagation()} onClick={() => step(1)}>
          <ChevronRight size={24} aria-hidden />
        </button>
      </div>

      <footer>
        <textarea key={photo.id} ref={words} rows={1} aria-label="Description (for screen readers and Google)" placeholder="Add a description" defaultValue={photo.alt ?? ''} onBlur={(e) => onDescribe(photo, e.target.value.trim())} />
        <div>
          <small>
            {photo.width} × {photo.height}
            {photo.filesize ? ` · ${(photo.filesize / 1e6).toFixed(1)} MB` : ''}
            {(photo.width ?? 0) < 1600 ? ' · small: may look soft as a cover' : ''}
          </small>
          {details && (
            <Link className="st-btn" href={`/admin/collections/media/${photo.id}`}>
              <SlidersHorizontal size={16} aria-hidden /> Crop & details
            </Link>
          )}
          {onDeleted && (
            <button type="button" className="st-btn st-lb-delete" onClick={() => setAsking(true)}>
              <Trash2 size={16} aria-hidden /> Delete
            </button>
          )}
          {onUse && (
            <button
              type="button"
              className="st-btn st-primary"
              onClick={() => {
                keep()
                onUse(photo)
              }}
            >
              Use this photo
            </button>
          )}
        </div>
      </footer>

      {asking && (
        <Confirm
          chosen={[{ id: photo.id, name }]}
          collection="media"
          count={(n) => `${n} photo${n === 1 ? '' : 's'}`}
          caution={(ids) => cautions.media(ids, [{ id: photo.id, name }])}
          onClose={() => setAsking(false)}
          onDeleted={(ids) => {
            if (!ids.length) return
            // Move on to the neighbour, as the Photos app does; with none left, leave.
            const next = photos[at + 1] ?? photos[at - 1]
            unzoom()
            onDeleted?.(ids)
            if (next) onShow(next)
            else onClose()
          }}
        />
      )}
    </dialog>,
    document.body,
  )
}

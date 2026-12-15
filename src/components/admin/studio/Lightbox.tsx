'use client'

/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import type { Photo } from './photos'

/**
 * A dialog puts the cursor in the first box it finds, which opens the keyboard on a phone.
 * Give this to a button instead, so it starts there.
 */
export const startHere = (el: HTMLElement | null) => el?.setAttribute('autofocus', '')

/**
 * One photo, large, over the page. Arrows (or the keyboard) step through the
 * others; the close button, Esc or a click anywhere outside closes it.
 */
export function Lightbox({
  photos,
  id,
  onShow,
  onClose,
  onDescribe,
  onNearEnd,
  details,
}: {
  photos: Photo[]
  id: number
  onShow: (photo: Photo) => void
  onClose: () => void
  onDescribe: (photo: Photo, alt: string) => void
  /** Called on reaching the last photo loaded, so more can be fetched. */
  onNearEnd?: () => void
  details?: boolean
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const words = useRef<HTMLTextAreaElement>(null)
  const swipe = useRef<number | null>(null)
  const at = photos.findIndex((p) => p.id === id)
  const photo = photos[at]

  useEffect(() => {
    const d = dialog.current
    if (d && !d.open) d.showModal()
  }, [])

  useEffect(() => {
    if (at >= 0 && at >= photos.length - 2) onNearEnd?.()
    // Have the neighbours ready, so stepping doesn't blink.
    for (const n of [photos[at - 1], photos[at + 1]]) if (n) new Image().src = n.sizes?.hero?.url ?? n.url ?? ''
  }, [at, photos, onNearEnd])

  if (!photo) return null

  /** What was typed is kept before the photo changes or the window closes. */
  const keep = () => {
    const text = words.current?.value.trim()
    if (text !== undefined) onDescribe(photo, text)
  }
  const step = (by: number) => {
    const next = photos[at + by]
    if (!next) return
    keep()
    onShow(next)
  }
  const close = () => dialog.current?.close()

  return createPortal(
    <dialog
      ref={dialog}
      className="st-lightbox"
      aria-label={`Photo ${at + 1} of ${photos.length}`}
      // The dialog covers the screen; a click that lands on it, not on the content, is outside.
      onClick={(e) => e.target === e.currentTarget && close()}
      onClose={(e) => {
        e.stopPropagation()
        keep()
        onClose()
      }}
      onCancel={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        if (e.target instanceof HTMLTextAreaElement) return
        if (e.key === 'ArrowLeft') step(-1)
        else if (e.key === 'ArrowRight') step(1)
      }}
    >
      <figure>
        <img
          onTouchStart={(e) => (swipe.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            const moved = swipe.current === null ? 0 : e.changedTouches[0].clientX - swipe.current
            swipe.current = null
            if (Math.abs(moved) > 50) step(moved < 0 ? 1 : -1)
          }}
          key={photo.id} src={photo.sizes?.hero?.url ?? photo.url ?? ''} alt={photo.alt || photo.filename || 'Photo'} />
        <figcaption>
          <span>
            <b>{photo.filename}</b>
            <small>
              {at + 1} of {photos.length} · {photo.width} × {photo.height}
              {photo.filesize ? ` · ${(photo.filesize / 1e6).toFixed(1)} MB` : ''}
              {(photo.width ?? 0) < 1600 ? ' · small: may look soft as a cover' : ''}
            </small>
          </span>
          <textarea key={photo.id} ref={words} rows={2} aria-label="Description (for screen readers and Google)" placeholder="Describe this photo (for screen readers and Google)" defaultValue={photo.alt ?? ''} onBlur={(e) => onDescribe(photo, e.target.value.trim())} />
          {details && (
            <Link className="st-btn" href={`/admin/collections/media/${photo.id}`}>
              Details, crop or delete
            </Link>
          )}
        </figcaption>
      </figure>
      <button type="button" className="st-lb-close" aria-label="Close" ref={startHere} onClick={close}>
        <X size={20} aria-hidden />
      </button>
      <button type="button" className="st-lb-prev" aria-label="Previous photo" disabled={at === 0} onClick={() => step(-1)}>
        <ChevronLeft size={24} aria-hidden />
      </button>
      <button type="button" className="st-lb-next" aria-label="Next photo" disabled={at === photos.length - 1} onClick={() => step(1)}>
        <ChevronRight size={24} aria-hidden />
      </button>
    </dialog>,
    document.body,
  )
}

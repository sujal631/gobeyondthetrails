'use client'

/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useAuth, useDocumentInfo, useField } from '@payloadcms/ui'
import { ImagePlus } from 'lucide-react'
import { dragged, faceOf, faceStyle, MAX_ZOOM, type Face } from '@/lib/face'
import { FACE_EVENT, type Shown } from '../studio/LiveAvatar'
import { PhotoPicker } from '../studio/PhotoPicker'
import { ACCEPT, type Photo } from '../studio/photos'
import { remember, toId, usePhotos } from './media'
import { useUpload } from './Photos'

/**
 * A person's profile photo. Tap the empty circle to add one from the phone; then
 * drag it to move it, and pinch or slide to zoom.
 */
export function Portrait({ path }: { path: string }) {
  const { value, setValue } = useField<number | null>({ path })
  const { value: saved, setValue: setSaved } = useField<Face | null>({ path: 'avatarFrame' })
  const [open, setOpen] = useState(false)
  const id = toId(value)
  const [photo] = usePhotos(id ? [id] : [])
  const face = faceOf(saved, photo as Photo & { focalX?: number; focalY?: number })

  // The latest frame, for gestures that move faster than the page redraws.
  const now = useRef(face)
  useEffect(() => {
    now.current = face
  })
  const change = (next: Face) => {
    now.current = next
    setSaved(next)
  }
  // On your own account, the small picture at the top moves with this one.
  const { user } = useAuth()
  const { id: person } = useDocumentInfo()
  const own = Boolean(user) && person === user?.id
  const src = photo?.sizes?.card?.url ?? photo?.url ?? null
  const ready = !id || Boolean(photo)
  useEffect(() => {
    if (own && ready) window.dispatchEvent(new CustomEvent<Shown>(FACE_EVENT, { detail: { src: id ? src : null, face: { x: face.x, y: face.y, z: face.z } } }))
  }, [own, ready, id, src, face.x, face.y, face.z])
  useEffect(() => () => void window.dispatchEvent(new CustomEvent(FACE_EVENT, { detail: null })), [])

  const pick = (next: number | null) => {
    setValue(next)
    setSaved(null)
  }
  const up = useUpload((list) => pick(list[0].id))
  const file = useRef<HTMLInputElement>(null)
  const choose = () => file.current?.click()

  const fingers = useRef(new Map<number, { x: number; y: number }>())
  const circle = useRef<HTMLDivElement>(null)
  const size = () => ({ side: circle.current?.clientWidth ?? 1, w: photo?.width || 1, h: photo?.height || 1 })
  const span = () => {
    const [a, b] = [...fingers.current.values()]
    return b ? Math.hypot(a.x - b.x, a.y - b.y) : 0
  }
  const move = (e: React.PointerEvent) => {
    const was = fingers.current.get(e.pointerId)
    if (!was) return
    const before = span()
    fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (before) return change({ ...now.current, z: Math.min(MAX_ZOOM, Math.max(1, now.current.z * (span() / before))) })
    const { side, w, h } = size()
    change(dragged(now.current, e.clientX - was.x, e.clientY - was.y, side, w, h))
  }
  const nudge = (e: React.KeyboardEvent) => {
    const step = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] }[e.key]
    if (!step) return
    e.preventDefault()
    const { side, w, h } = size()
    change(dragged(now.current, step[0], step[1], side, w, h))
  }
  const lift = (e: React.PointerEvent) => void fingers.current.delete(e.pointerId)

  return (
    <div className="cv-block cv-portrait">
      {id ? (
        <div
          ref={circle}
          className="cv-face cv-face-move"
          role="group"
          tabIndex={0}
          aria-label="Profile photo. Drag or use the arrow keys to move it."
          onKeyDown={nudge}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
          }}
          onPointerMove={move}
          onPointerUp={lift}
          onPointerCancel={lift}
        >
          {photo && <img src={src ?? ''} alt="" draggable={false} style={faceStyle(face)} />}
        </div>
      ) : (
        <button type="button" className="cv-face" aria-label="Add profile photo" onClick={choose}>
          <ImagePlus size={28} aria-hidden />
        </button>
      )}
      <div>
        <span className="cv-label">Profile photo</span>
        {id ? (
          <label className="cv-zoom">
            Zoom
            <input type="range" min={1} max={MAX_ZOOM} step={0.01} value={face.z} onChange={(e) => change({ ...now.current, z: +e.target.value })} />
          </label>
        ) : null}
        <div className="cv-portrait-tools">
          <button type="button" className="st-btn st-primary" disabled={up.busy} onClick={choose}>
            Upload photo
          </button>
          <button type="button" className="st-btn" onClick={() => setOpen(true)}>
            Library
          </button>
          {id ? (
            <button type="button" className="st-btn" onClick={() => pick(null)}>
              Remove
            </button>
          ) : null}
        </div>
        <p className="cv-help">{up.busy ? 'Uploading…' : id ? 'Drag the photo to move it. Press Save to keep it.' : 'Press Save to keep it.'}</p>
        {up.error && <p className="cv-problem">{up.error}</p>}
      </div>
      <input
        ref={file}
        type="file"
        accept={ACCEPT}
        hidden
        onChange={(e) => {
          const files = [...(e.target.files ?? [])]
          e.target.value = ''
          if (files.length) void up.send(files.slice(0, 1))
        }}
      />
      {open && createPortal(<PhotoPicker current={id} onUse={(p) => (remember(p), pick(p.id))} onClose={() => setOpen(false)} />, document.body)}
    </div>
  )
}

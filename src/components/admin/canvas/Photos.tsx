'use client'

/* eslint-disable @next/next/no-img-element */
import { useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useField } from '@payloadcms/ui'
import { ArrowLeft, ArrowRight, ImagePlus, Images, RefreshCw, X } from 'lucide-react'
import { Tick } from '../board/select'
import { PhotoPicker } from '../studio/PhotoPicker'
import { ACCEPT, uploadPhoto, type Photo } from '../studio/photos'
import { remember, toId, usePhotos } from './media'

const src = (p?: Photo, big = false) => (big ? p?.sizes?.hero?.url : undefined) ?? p?.sizes?.card?.url ?? p?.url ?? undefined
const framing = (p?: Photo): React.CSSProperties => ({ objectPosition: `${p?.focalX ?? 50}% ${p?.focalY ?? 50}%` })

/** Upload files dropped or chosen, one by one. */
function useUpload(done: (p: Photo[]) => void) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const send = async (files: File[]) => {
    setError('')
    setBusy(true)
    const added: Photo[] = []
    for (const file of files) {
      try {
        const photo = await uploadPhoto(file)
        remember(photo)
        added.push(photo)
      } catch (e) {
        setError((e as Error).message)
      }
    }
    if (added.length) done(added)
    setBusy(false)
  }
  return { busy, error, send }
}

const dropping = (send: (f: File[]) => void) => ({
  onDragOver: (e: React.DragEvent) => {
    if (!e.dataTransfer.types.includes('Files')) return
    e.preventDefault()
    e.stopPropagation()
    e.currentTarget.setAttribute('data-over', 'true')
  },
  onDragLeave: (e: React.DragEvent) => e.currentTarget.removeAttribute('data-over'),
  onDrop: (e: React.DragEvent) => {
    if (!e.dataTransfer.files.length) return
    e.preventDefault()
    e.stopPropagation()
    e.currentTarget.removeAttribute('data-over')
    send([...e.dataTransfer.files])
  },
})

/** The library opens outside the form, so nothing in it can submit the page. */
const Library = (props: React.ComponentProps<typeof PhotoPicker>) => createPortal(<PhotoPicker {...props} />, document.body)

/** The big cover photo at the top of a page. */
export function Cover({ path, label, help }: { path: string; label?: string; help?: string }) {
  const { value, setValue, showError, errorMessage } = useField<number | null>({ path })
  const [open, setOpen] = useState(false)
  const id = toId(value)
  const [photo] = usePhotos(id ? [id] : [])
  const up = useUpload((list) => setValue(list[0].id))

  const box = (
    <div className={label ? 'cv-cover cv-small-cover' : 'cv-cover'} data-empty={!id} {...dropping((f) => up.send(f.slice(0, 1)))}>
      {id ? (
        <>
          {photo && <img src={src(photo, true)} alt={photo.alt || 'Cover photo'} style={framing(photo)} />}
          <div className="cv-cover-tools">
            <button type="button" className="st-btn" onClick={() => setOpen(true)}>
              <RefreshCw size={15} aria-hidden /> {label ? 'Change' : 'Change cover'}
            </button>
            <button type="button" className="st-btn" onClick={() => setValue(null)}>
              <X size={15} aria-hidden /> Remove
            </button>
          </div>
        </>
      ) : (
        <button type="button" className="cv-drop" onClick={() => setOpen(true)}>
          <ImagePlus size={28} aria-hidden />
          <b>{label ? 'Add a photo' : 'Add a cover photo'}</b>
          <span>Tap to choose, or drag one here</span>
        </button>
      )}
      {up.busy && <p className="cv-busy">Uploading…</p>}
      {(up.error || (showError && errorMessage)) && <p className="cv-problem">{up.error || errorMessage}</p>}
      {open && <Library current={id} onUse={(p) => (remember(p), setValue(p.id))} onClose={() => setOpen(false)} />}
    </div>
  )
  if (!label) return box
  return (
    <div className="cv-block">
      <span className="cv-label">{label}</span>
      {box}
      {help && <p className="cv-help">{help}</p>}
    </div>
  )
}

/** A person's round profile photo. Tapping it goes straight to the phone's own photos. */
export function Portrait({ path }: { path: string }) {
  const { value, setValue } = useField<number | null>({ path })
  const [open, setOpen] = useState(false)
  const id = toId(value)
  const [photo] = usePhotos(id ? [id] : [])
  const up = useUpload((list) => setValue(list[0].id))
  const file = useRef<HTMLInputElement>(null)
  const choose = () => file.current?.click()

  return (
    <div className="cv-block cv-portrait" {...dropping((f) => up.send(f.slice(0, 1)))}>
      <button type="button" className="cv-face" aria-label={id ? 'Change profile photo' : 'Add profile photo'} onClick={choose}>
        {id && photo ? <img src={src(photo)} alt="" style={framing(photo)} /> : <ImagePlus size={28} aria-hidden />}
      </button>
      <div>
        <span className="cv-label">Profile photo</span>
        <div className="cv-portrait-tools">
          <button type="button" className="st-btn st-primary" disabled={up.busy} onClick={choose}>
            Upload photo
          </button>
          <button type="button" className="st-btn" onClick={() => setOpen(true)}>
            Library
          </button>
          {id ? (
            <button type="button" className="st-btn" onClick={() => setValue(null)}>
              Remove
            </button>
          ) : null}
        </div>
        <p className="cv-help">{up.busy ? 'Uploading…' : 'Press Save to keep it.'}</p>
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
      {open && <Library current={id} onUse={(p) => (remember(p), setValue(p.id))} onClose={() => setOpen(false)} />}
    </div>
  )
}

/** Many photos as large tiles: add, remove, drag into order. */
export function Gallery({ path, label = 'Photos', help, small }: { path: string; label?: string; help?: string; small?: boolean }) {
  const { value, setValue } = useField<unknown[]>({ path })
  const ids = (Array.isArray(value) ? value : []).map(toId).filter(Boolean) as number[]
  const photos = usePhotos(ids)
  const [open, setOpen] = useState(false)
  const [from, setFrom] = useState<number | null>(null)
  const [ticked, setTicked] = useState<number[] | null>(null)
  const tick = (id: number) => setTicked((l) => (l ? (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]) : l))
  const add = (more: number[]) => setValue([...new Set([...ids, ...more])])
  const up = useUpload((list) => add(list.map((p) => p.id)))
  const move = (to: number) => {
    if (from === null || from === to) return
    const next = [...ids]
    next.splice(to, 0, ...next.splice(from, 1))
    setValue(next)
    setFrom(to)
  }

  const swap = (a: number, b: number) => {
    const next = [...ids]
    ;[next[a], next[b]] = [next[b], next[a]]
    setValue(next)
  }

  return (
    <div className={`cv-block cv-gallery ${small ? 'cv-small' : ''}`} {...dropping(up.send)}>
      <span className="cv-label">
        {label}
        {ids.length ? <i>{ids.length}</i> : null}
        {ids.length > 1 && (
          <button type="button" className="cv-select" onClick={() => setTicked(ticked ? null : [])}>
            {ticked ? 'Done' : 'Select'}
          </button>
        )}
      </span>
      <ul>
        {ids.map((id, i) => (
          <li key={id} data-picked={ticked?.includes(id)} draggable={!ticked} onDragStart={() => setFrom(i)} onDragEnd={() => setFrom(null)} onDragEnter={() => move(i)} onDragOver={(e) => from !== null && e.preventDefault()}>
            {photos[i] && <img src={src(photos[i])} alt={photos[i]?.alt || 'Photo'} style={framing(photos[i])} draggable={false} />}
            {ticked ? (
              <button type="button" className="cv-pick" aria-pressed={ticked.includes(id)} aria-label={`Select photo ${i + 1}`} onClick={() => tick(id)}>
                <Tick on={ticked.includes(id)} />
              </button>
            ) : (
              <>
              <span className="cv-move">
                <button type="button" aria-label="Move earlier" disabled={i === 0} onClick={() => swap(i, i - 1)}>
                  <ArrowLeft size={15} aria-hidden />
                </button>
                <button type="button" aria-label="Move later" disabled={i === ids.length - 1} onClick={() => swap(i, i + 1)}>
                  <ArrowRight size={15} aria-hidden />
                </button>
              </span>
              <button type="button" className="cv-out" aria-label="Take this photo out" onClick={() => setValue(ids.filter((x) => x !== id))}>
                <X size={14} aria-hidden />
              </button>
              </>
            )}
          </li>
        ))}
        <li className="cv-add">
          <button type="button" onClick={() => setOpen(true)}>
            <Images size={20} aria-hidden />
            <span>{up.busy ? 'Uploading…' : 'Add photos'}</span>
          </button>
        </li>
      </ul>
      {ticked && (
        <div className="cv-picked">
          <button type="button" className="cv-more" onClick={() => setTicked(ticked.length === ids.length ? [] : ids)}>
            {ticked.length === ids.length ? 'Clear' : 'Select all'}
          </button>
          <button
            type="button"
            className="cv-more"
            disabled={!ticked.length}
            onClick={() => {
              setValue(ids.filter((x) => !ticked.includes(x)))
              setTicked(null)
            }}
          >
            Take {ticked.length || ''} out
          </button>
          <span className="cv-help">They stay in your library.</span>
        </div>
      )}
      {help && <p className="cv-help">{help}</p>}
      {up.error && <p className="cv-problem">{up.error}</p>}
      {open && <Library multiple taken={ids} onUseMany={(list) => (list.forEach(remember), add(list.map((p) => p.id)))} onClose={() => setOpen(false)} />}
    </div>
  )
}

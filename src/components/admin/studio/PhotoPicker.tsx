'use client'

/* eslint-disable @next/next/no-img-element */
import { useCallback, useEffect, useRef, useState } from 'react'
import { ImageUp } from 'lucide-react'
import { api, send } from './api'
import { Lightbox, startHere } from './Lightbox'
import { cautions } from '../board/cautions'
import { SelectBar, SelectButton, Tick, useSelect } from '../board/select'
import { ACCEPT, uploadPhoto, type Photo } from './photos'

const PER_PAGE = 40

/**
 * The photo library, full size: drop photos in, look at them large, choose one.
 * With `onUse` it picks a photo for a place on the page; without, it just browses,
 * and there photos can be ticked and deleted.
 */
export function PhotoPicker({
  current,
  onUse,
  onClose,
  multiple,
  taken = [],
  onUseMany,
  inline,
  onDeleted,
}: {
  current?: number
  onUse?: (photo: Photo) => void
  onClose?: () => void
  /** Tick several at once (galleries). `taken` are already there. */
  multiple?: boolean
  taken?: number[]
  onUseMany?: (photos: Photo[]) => void
  /** The library as a page of its own, not a window over one. */
  inline?: boolean
  /** Told which photos were deleted from the library. */
  onDeleted?: (ids: number[]) => void
}) {
  const dialog = useRef<HTMLDialogElement | null>(null)
  /** The window itself: the selection bar has to be inside it, or it sits hidden behind. */
  const [shell, setShell] = useState<HTMLElement | null>(null)
  const hold = useCallback((el: HTMLDialogElement | null) => {
    dialog.current = el
    setShell(el)
  }, [])
  const managing = !onUse && !multiple
  const [photos, setPhotos] = useState<Photo[] | null>(null)
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [more, setMore] = useState(false)
  const [picked, setPicked] = useState<Photo | null>(null)
  const [ticked, setTicked] = useState<Photo[]>([])
  const sel = useSelect()
  const things = (photos ?? []).map((p) => ({ id: p.id, name: p.filename ?? `Photo ${p.id}` }))
  const tick = (photo: Photo) => setTicked((list) => (list.some((p) => p.id === photo.id) ? list.filter((p) => p.id !== photo.id) : [...list, photo]))
  const [sending, setSending] = useState<{ done: number; of: number } | null>(null)
  const [errors, setErrors] = useState<string[]>([])
  const [over, setOver] = useState(false)
  /** The photo being looked at large. */
  const [big, setBig] = useState<number | null>(null)
  /** Press and hold a photo to start selecting, as on a phone. */
  const press = useRef<{ timer: number; x: number; y: number; done: boolean }>({ timer: 0, x: 0, y: 0, done: false })
  const letGo = () => window.clearTimeout(press.current.timer)
  const loadMore = useCallback(() => setPage((n) => (more && photos && photos.length >= n * PER_PAGE ? n + 1 : n)), [more, photos])

  useEffect(() => {
    if (!inline) dialog.current?.showModal()
  }, [inline])

  useEffect(() => {
    const wait = window.setTimeout(
      () => {
        const search = query.trim() ? `&where[or][0][filename][like]=${encodeURIComponent(query.trim())}&where[or][1][alt][like]=${encodeURIComponent(query.trim())}` : ''
        api(`/api/media?depth=0&sort=-createdAt&limit=${PER_PAGE}&page=${page}${search}`)
          .then((r) => {
            setPhotos((old) => (page === 1 || !old ? r.docs : [...old, ...(r.docs as Photo[]).filter((d) => !old.some((o) => o.id === d.id))]))
            setMore(Boolean(r.hasNextPage))
            if (page === 1) setPicked((p) => p ?? (r.docs as Photo[]).find((d) => d.id === current) ?? null)
          })
          .catch((e) => setErrors([e.message]))
      },
      query ? 250 : 0,
    )
    return () => window.clearTimeout(wait)
  }, [query, page, current])

  const upload = async (files: File[]) => {
    if (!files.length || sending) return
    setErrors([])
    setSending({ done: 0, of: files.length })
    for (const [i, file] of files.entries()) {
      try {
        const photo = await uploadPhoto(file)
        setPhotos((old) => [photo, ...(old ?? [])])
        setPicked(photo)
        if (multiple) setTicked((list) => [...list, photo])
      } catch (e) {
        setErrors((list) => [...list, (e as Error).message])
      }
      setSending({ done: i + 1, of: files.length })
    }
    setSending(null)
  }

  const describe = async (photo: Photo, alt: string) => {
    if (alt === (photo.alt ?? '')) return
    try {
      await send(`/api/media/${photo.id}`, { alt }, 'PATCH')
      setPhotos((old) => old?.map((p) => (p.id === photo.id ? { ...p, alt } : p)) ?? null)
      setPicked((p) => (p?.id === photo.id ? { ...p, alt } : p))
    } catch (e) {
      setErrors([(e as Error).message])
    }
  }

  const use = (photo: Photo) => {
    onUse?.(photo)
    dialog.current?.close()
  }

  /** Photos gone from the library. */
  const removed = (ids: number[]) => {
    setPhotos((old) => old?.filter((p) => !ids.includes(p.id)) ?? null)
    setPicked((p) => (p && ids.includes(p.id) ? null : p))
    if (ids.length) onDeleted?.(ids)
  }
  const choosing = Boolean(onUse) || Boolean(multiple)

  const Shell = (inline ? 'section' : 'dialog') as 'dialog'
  return (
    <Shell
      ref={hold}
      className={inline ? 'st-library-dialog st-inline' : 'st-library-dialog'}
      data-over={over}
      aria-label="Your photos"
      // Closing a window opened from this one (delete, large view) must not close this one.
      onClose={(e) => e.target === e.currentTarget && onClose?.()}
      onDragOver={(e) => {
        if (!e.dataTransfer.types.includes('Files')) return
        e.preventDefault()
        setOver(true)
      }}
      onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setOver(false)}
      onDrop={(e) => {
        e.preventDefault()
        setOver(false)
        void upload([...e.dataTransfer.files])
      }}
    >
      <header>
        <h2>Your photos</h2>
        <input
          type="search"
          placeholder="Search by name or description"
          aria-label="Search photos"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setPage(1)
          }}
        />
        <label className="st-btn st-primary st-file">
          <ImageUp size={16} aria-hidden /> Upload photos
          <input
            type="file"
            multiple
            accept={ACCEPT}
            disabled={Boolean(sending)}
            onChange={(e) => {
              const files = [...(e.target.files ?? [])]
              e.target.value = ''
              void upload(files)
            }}
          />
        </label>
        {managing && <SelectButton sel={sel} />}
        {!inline && (
          <button type="button" className="st-btn" ref={startHere} onClick={() => dialog.current?.close()}>
            Close
          </button>
        )}
      </header>

      <div className="st-status" role="status">
        {sending && <p>Uploading {Math.min(sending.done + 1, sending.of)} of {sending.of}…</p>}
        {errors.map((e) => (
          <p key={e} className="st-error">
            {e}
          </p>
        ))}
      </div>

      <div className="st-shelf" data-solo={!choosing}>
        <div className="st-grid">
          {photos?.length === 0 && <p>{query ? 'No photo matches that.' : 'No photos yet. Drag some in, or press Upload photos.'}</p>}
          {!photos && <p>Loading your photos…</p>}
          {photos?.map((p) => {
            const on = sel.on ? sel.has(p.id) : multiple ? ticked.some((t) => t.id === p.id) : picked?.id === p.id
            return (
              <button
                type="button"
                key={p.id}
                data-id={p.id}
                aria-pressed={on}
                disabled={taken.includes(p.id)}
                onPointerDown={(e) => {
                  letGo()
                  press.current = { timer: 0, x: e.clientX, y: e.clientY, done: false }
                  if (!managing || sel.on || e.pointerType === 'mouse') return
                  press.current.timer = window.setTimeout(() => {
                    press.current.done = true
                    sel.start()
                    sel.pick(p.id)
                  }, 450)
                }}
                onPointerMove={(e) => Math.hypot(e.clientX - press.current.x, e.clientY - press.current.y) > 10 && letGo()}
                onPointerUp={letGo}
                onPointerCancel={letGo}
                onContextMenu={(e) => managing && e.preventDefault()}
                onClick={() => {
                  // The finger lifting after a long press is not another tap.
                  if (press.current.done) return void (press.current.done = false)
                  if (sel.on) return sel.pick(p.id)
                  setPicked(p)
                  if (multiple) tick(p)
                  // One tap opens it. With a mouse and a spot to fill, the preview beside is enough.
                  else if (!onUse || window.matchMedia('(max-width: 760px), (hover: none)').matches) setBig(p.id)
                }}
                onDoubleClick={() => onUse && use(p)}
              >
                <img draggable={false} decoding="async" src={p.sizes?.thumb?.url ?? p.sizes?.card?.url ?? p.url ?? ''} alt={p.alt || p.filename || 'Photo'} loading="lazy" />
                {(sel.on || multiple) && <Tick on={on} />}
                {p.id === current && <span>On this spot now</span>}
                {taken.includes(p.id) && <span>Already added</span>}
              </button>
            )
          })}
          {more && (
            <button type="button" className="st-btn st-more" onClick={() => setPage((n) => n + 1)}>
              Show more
            </button>
          )}
        </div>

        {choosing && !inline && (
        <aside data-empty={!picked && !multiple} data-one={!multiple}>
          {multiple && (
            <button
              type="button"
              className="st-btn st-primary"
              disabled={!ticked.length}
              onClick={() => {
                onUseMany?.(ticked)
                dialog.current?.close()
              }}
            >
              {ticked.length ? `Add ${ticked.length} photo${ticked.length === 1 ? '' : 's'}` : 'Tick photos to add'}
            </button>
          )}
          {picked ? (
            <>
              <button type="button" className="st-preview" title="See it large" onClick={() => setBig(picked.id)}>
                <img src={picked.sizes?.card?.url ?? picked.url ?? ''} alt={picked.alt || 'Chosen photo'} />
              </button>
              <p>
                <b>{picked.filename}</b>
                <br />
                {picked.width} × {picked.height}
                {picked.filesize ? ` · ${(picked.filesize / 1e6).toFixed(1)} MB` : ''}
                {(picked.width ?? 0) < 1600 ? ' · small: may look soft as a cover' : ''}
              </p>
              <label>
                Description (for screen readers and Google)
                <textarea key={picked.id} rows={2} defaultValue={picked.alt ?? ''} onBlur={(e) => describe(picked, e.target.value.trim())} />
              </label>
              {onUse && (
                <button type="button" className="st-btn st-primary" onClick={() => use(picked)}>
                  Use this photo
                </button>
              )}
            </>
          ) : (
            <p>Choose a photo to see it large. You can also drag photos from your computer onto this window.</p>
          )}
        </aside>
        )}
      </div>
      {big !== null && photos && (
        <Lightbox
          photos={photos}
          id={big}
          details={inline}
          tile={(n) => shell?.querySelector(`[data-id="${n}"]`) ?? null}
          onUse={onUse ? use : undefined}
          onDeleted={managing ? removed : undefined}
          onShow={(p) => (setBig(p.id), setPicked(p))}
          onClose={() => setBig(null)}
          onDescribe={describe}
          onNearEnd={loadMore}
        />
      )}
      {managing && (
        <SelectBar
          sel={sel}
          into={inline ? undefined : shell}
          shown={things.map((t) => t.id)}
          things={things}
          collection="media"
          noun={['photo', 'photos']}
          caution={(ids) => cautions.media(ids, things)}
          onDeleted={removed}
        />
      )}
    </Shell>
  )
}

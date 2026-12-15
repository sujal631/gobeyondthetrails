'use client'

import { useEffect, useRef, useState } from 'react'
import { useField, useForm, useFormFields } from '@payloadcms/ui'
import { ArrowDown, ArrowUp, ChevronDown, GripVertical, MapPin, Plus, Trash2, X } from 'lucide-react'
import { Gallery } from './Photos'
import { Grow } from './Text'

type ListProps = { path: string; schemaPath?: string; label?: string }

/** The rows of an array field, with add / remove / move. */
function useRows({ path, schemaPath }: ListProps) {
  const rows = useFormFields(([f]) => (f[path] as { rows?: { id: string }[] } | undefined)?.rows) ?? []
  const { addFieldRow, removeFieldRow, moveFieldRow, setModified } = useForm()
  return {
    rows,
    add: (at = rows.length) => {
      addFieldRow({ path, schemaPath: schemaPath ?? path, rowIndex: at })
      setModified(true)
    },
    remove: (i: number) => {
      removeFieldRow({ path, rowIndex: i })
      setModified(true)
    },
    move: (from: number, to: number) => {
      if (from === to) return
      moveFieldRow({ path, moveFromIndex: from, moveToIndex: to })
      setModified(true)
    },
  }
}

/** Drag a row by its handle. */
function useDrag(move: (from: number, to: number) => void, count: number) {
  const [from, setFrom] = useState<number | null>(null)
  return {
    /** Dragging doesn't work with a finger, so touch screens get arrows. */
    arrows: (i: number) => (
      <span className="cv-move">
        <button type="button" aria-label="Move up" disabled={i === 0} onClick={() => move(i, i - 1)}>
          <ArrowUp size={15} aria-hidden />
        </button>
        <button type="button" aria-label="Move down" disabled={i === count - 1} onClick={() => move(i, i + 1)}>
          <ArrowDown size={15} aria-hidden />
        </button>
      </span>
    ),
    handle: (i: number) => ({
      draggable: true,
      onDragStart: (e: React.DragEvent) => {
        setFrom(i)
        const row = (e.currentTarget as HTMLElement).closest('li')
        if (row) e.dataTransfer.setDragImage(row, 20, 20)
      },
      onDragEnd: () => setFrom(null),
    }),
    target: (i: number) => ({
      onDragOver: (e: React.DragEvent) => {
        if (from === null) return
        e.preventDefault()
      },
      onDrop: (e: React.DragEvent) => {
        if (from === null) return
        e.preventDefault()
        move(from, i)
        setFrom(null)
      },
    }),
  }
}

function LineRow({ path, onEnter, onEmpty, focus }: { path: string; onEnter: () => void; onEmpty: () => void; focus: boolean }) {
  const { value, setValue, showError } = useField<string>({ path })
  return (
    <Grow
      focus={focus}
      aria-label="List line"
      aria-invalid={showError}
      placeholder="Type and press Enter"
      value={value ?? ''}
      onChange={(v) => setValue(v.replace(/\n/g, ' '))}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault()
          onEnter()
        } else if (e.key === 'Backspace' && !value) {
          e.preventDefault()
          onEmpty()
        }
      }}
    />
  )
}

/** A simple list you type like a note: Enter for the next line. */
export function Lines({ path, schemaPath, label, mark = 'dot', add: addLabel = 'Add a line' }: ListProps & { mark?: 'dot' | 'yes' | 'no' | 'star'; add?: string }) {
  const { rows, add, remove, move } = useRows({ path, schemaPath })
  const drag = useDrag(move, rows.length)
  const [focus, setFocus] = useState<number | null>(null)
  const insert = (at: number) => {
    add(at)
    setFocus(at)
  }
  return (
    <div className={`cv-block cv-lines cv-mark-${mark}`}>
      <span className="cv-label">{label}</span>
      <ul>
        {rows.map((r, i) => (
          <li key={r.id} {...drag.target(i)}>
            <span className="cv-grip" {...drag.handle(i)} title="Drag to reorder">
              <GripVertical size={14} aria-hidden />
            </span>
            {drag.arrows(i)}
            <span className="cv-bullet" aria-hidden />
            <LineRow path={`${path}.${i}.text`} focus={focus === i} onEnter={() => insert(i + 1)} onEmpty={() => (remove(i), setFocus(Math.max(0, i - 1)))} />
            <button type="button" aria-label="Remove this line" onClick={() => remove(i)}>
              <X size={14} aria-hidden />
            </button>
          </li>
        ))}
      </ul>
      <button type="button" className="cv-more" onClick={() => insert(rows.length)}>
        <Plus size={15} aria-hidden /> {addLabel}
      </button>
    </div>
  )
}

function Bit({ path, label, unit }: { path: string; label: string; unit: string }) {
  const { value, setValue } = useField<number | null>({ path })
  return (
    <label>
      <span>{label}</span>
      <span>
        <input type="number" inputMode="decimal" placeholder="–" value={value ?? ''} onChange={(e) => setValue(e.target.value === '' ? null : Number(e.target.value))} onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()} onWheel={(e) => e.currentTarget.blur()} />
        <i>{unit}</i>
      </span>
    </label>
  )
}

/** One box for a map position: paste "28.7966, 83.9372" or a map link. */
function Position({ path }: { path: string }) {
  const lat = useField<number | null>({ path: `${path}.lat` })
  const lng = useField<number | null>({ path: `${path}.lng` })
  const shown = typeof lat.value === 'number' && typeof lng.value === 'number' ? `${lat.value}, ${lng.value}` : ''
  const [draft, setDraft] = useState<string | null>(null)
  const read = (text: string) => {
    setDraft(text)
    const m = text.match(/(-?\d{1,2}\.\d+)[,\s/]+(-?\d{1,3}\.\d+)/)
    if (m && Math.abs(+m[1]) <= 90 && Math.abs(+m[2]) <= 180) {
      lat.setValue(+m[1])
      lng.setValue(+m[2])
    } else if (!text.trim()) {
      lat.setValue(null)
      lng.setValue(null)
    }
  }
  return (
    <label className="cv-position">
      <MapPin size={15} aria-hidden />
      <input type="text" aria-label="Map position" placeholder="Map position: paste “28.7966, 83.9372” or a map link" value={draft ?? shown} onChange={(e) => read(e.target.value)} onBlur={() => setDraft(null)} onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()} />
    </label>
  )
}

function Day({ path, index, open, toggle, remove, drag }: { path: string; index: number; open: boolean; toggle: () => void; remove: () => void; drag: ReturnType<typeof useDrag> }) {
  const at = `${path}.${index}`
  const title = useField<string>({ path: `${at}.title` })
  const place = useField<string>({ path: `${at}.place` })
  const notes = useField<string>({ path: `${at}.notes` })
  const height = useFormFields(([f]) => f[`${at}.altitudeM`]?.value as number | undefined)
  const [asked, setAsked] = useState(false)

  return (
    <li className="cv-day" data-open={open} {...drag.target(index)}>
      <header>
        <span className="cv-grip" {...drag.handle(index)} title="Drag to reorder">
          <GripVertical size={15} aria-hidden />
        </span>
        {drag.arrows(index)}
        <b className="cv-num">{index + 1}</b>
        <input type="text" aria-label={`Day ${index + 1} title`} aria-invalid={title.showError} placeholder="Where did the day take you?" value={title.value ?? ''} onChange={(e) => title.setValue(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()} onFocus={() => !open && toggle()} />
        {!open && typeof height === 'number' && <small>{height.toLocaleString('en-US')} m</small>}
        <button type="button" className="cv-open" aria-expanded={open} aria-label={open ? 'Close this day' : 'Open this day'} onClick={toggle}>
          <ChevronDown size={18} aria-hidden />
        </button>
      </header>
      {/* Kept in the page when closed, so nothing typed is lost. */}
      <div className="cv-day-body" hidden={!open}>
        <textarea aria-label="Notes about the day" rows={4} placeholder="What happens on this day? Rough notes are fine." value={notes.value ?? ''} onChange={(e) => notes.setValue(e.target.value)} />
        <div className="cv-bits">
          <Bit path={`${at}.distanceKm`} label="Distance" unit="km" />
          <Bit path={`${at}.hours`} label="Walking" unit="hrs" />
          <Bit path={`${at}.gainM`} label="Climb" unit="m" />
          <Bit path={`${at}.altitudeM`} label="Highest" unit="m" />
        </div>
        <input type="text" className="cv-sleep" aria-label="Where you sleep" placeholder="Where you sleep" value={place.value ?? ''} onChange={(e) => place.setValue(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()} />
        <Position path={at} />
        <Gallery path={`${at}.photos`} label="Photos from this day" small />
        <button type="button" className="cv-remove" onClick={() => (asked ? remove() : setAsked(true))} onBlur={() => setAsked(false)}>
          <Trash2 size={15} aria-hidden /> {asked ? 'Click again to remove this day' : 'Remove day'}
        </button>
      </div>
    </li>
  )
}

/** The itinerary as a timeline, with the shape of the climb above it. */
export function Days({ path, schemaPath, label = 'Day by day' }: ListProps) {
  const { rows, add, remove, move } = useRows({ path, schemaPath })
  const [open, setOpen] = useState<string | null>(null)
  const drag = useDrag((a, b) => {
    move(a, b)
    setOpen(null)
  }, rows.length)
  const wantNew = useRef(false)
  const heights = useFormFields(([f]) => rows.map((_, i) => Number(f[`${path}.${i}.altitudeM`]?.value) || 0))
  useEffect(() => {
    if (!wantNew.current || !rows.length) return
    wantNew.current = false
    setOpen(rows[rows.length - 1].id)
  }, [rows])

  const known = heights.filter(Boolean)
  const top = Math.max(...known, 1)
  const low = Math.min(...known, top) * 0.8
  return (
    <div className="cv-block cv-days">
      <span className="cv-label">
        {label}
        {rows.length ? <i>{rows.length}</i> : null}
      </span>
      {known.length > 1 && (
        <div className="cv-profile" aria-hidden>
          {heights.map((h, i) => (
            <button type="button" tabIndex={-1} key={i} title={`Day ${i + 1}${h ? ` · ${h.toLocaleString('en-US')} m` : ''}`} data-on={open === rows[i]?.id} onClick={() => setOpen(rows[i].id)}>
              <span style={{ height: h ? `${12 + (88 * (h - low)) / (top - low || 1)}%` : '4px' }} />
            </button>
          ))}
        </div>
      )}
      {!rows.length && <p className="cv-help">No days yet. Add the first one and the elevation drawing on your page builds itself.</p>}
      <ol>
        {rows.map((r, i) => (
          <Day key={r.id} path={path} index={i} open={open === r.id} toggle={() => setOpen(open === r.id ? null : r.id)} remove={() => remove(i)} drag={drag} />
        ))}
      </ol>
      <button
        type="button"
        className="cv-more"
        onClick={() => {
          wantNew.current = true
          add()
        }}
      >
        <Plus size={15} aria-hidden /> Add day {rows.length + 1}
      </button>
    </div>
  )
}

function Question({ path, index, remove, drag }: { path: string; index: number; remove: () => void; drag: ReturnType<typeof useDrag> }) {
  const q = useField<string>({ path: `${path}.${index}.question` })
  const a = useField<string>({ path: `${path}.${index}.answer` })
  return (
    <li className="cv-faq-item" {...drag.target(index)}>
      <span className="cv-grip" {...drag.handle(index)} title="Drag to reorder">
        <GripVertical size={15} aria-hidden />
      </span>
      {drag.arrows(index)}
      <div>
        <input type="text" aria-label="Question" aria-invalid={q.showError} placeholder="What do people ask?" value={q.value ?? ''} onChange={(e) => q.setValue(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()} />
        <textarea aria-label="Answer" aria-invalid={a.showError} rows={2} placeholder="Your answer" value={a.value ?? ''} onChange={(e) => a.setValue(e.target.value)} />
      </div>
      <button type="button" aria-label="Remove this question" onClick={remove}>
        <X size={15} aria-hidden />
      </button>
    </li>
  )
}

export function Faq({ path, schemaPath, label = 'Questions people ask' }: ListProps) {
  const { rows, add, remove, move } = useRows({ path, schemaPath })
  const drag = useDrag(move, rows.length)
  return (
    <div className="cv-block cv-faq">
      <span className="cv-label">{label}</span>
      <ul>
        {rows.map((r, i) => (
          <Question key={r.id} path={path} index={i} remove={() => remove(i)} drag={drag} />
        ))}
      </ul>
      <button type="button" className="cv-more" onClick={() => add()}>
        <Plus size={15} aria-hidden /> Add a question
      </button>
    </div>
  )
}

type PairSpec = { a: string; b: string; aLabel: string; bLabel: string; aMax?: number; bMax?: number }

function Pair({ path, spec, remove, drag, index }: { path: string; spec: PairSpec; remove: () => void; drag: ReturnType<typeof useDrag>; index: number }) {
  const a = useField<string>({ path: `${path}.${index}.${spec.a}` })
  const b = useField<string>({ path: `${path}.${index}.${spec.b}` })
  return (
    <li className="cv-faq-item" {...drag.target(index)}>
      <span className="cv-grip" {...drag.handle(index)} title="Drag to reorder">
        <GripVertical size={15} aria-hidden />
      </span>
      {drag.arrows(index)}
      <div>
        <input type="text" aria-label={spec.aLabel} aria-invalid={a.showError} placeholder={spec.aLabel} maxLength={spec.aMax} value={a.value ?? ''} onChange={(e) => a.setValue(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()} />
        <Grow aria-label={spec.bLabel} aria-invalid={b.showError} placeholder={spec.bLabel} maxLength={spec.bMax} value={b.value ?? ''} onChange={(v) => b.setValue(v)} />
      </div>
      <button type="button" aria-label="Remove" onClick={remove}>
        <X size={15} aria-hidden />
      </button>
    </li>
  )
}

/** Short cards of two lines each, up to a maximum. */
export function Pairs({ path, schemaPath, label, help, add: addLabel, max, ...spec }: ListProps & PairSpec & { help?: string; add: string; max: number }) {
  const { rows, add, remove, move } = useRows({ path, schemaPath })
  const drag = useDrag(move, rows.length)
  return (
    <div className="cv-block cv-faq">
      <span className="cv-label">{label}</span>
      {help && <p className="cv-help cv-above">{help}</p>}
      <ul>
        {rows.map((r, i) => (
          <Pair key={r.id} path={path} spec={spec} index={i} remove={() => remove(i)} drag={drag} />
        ))}
      </ul>
      {rows.length < max && (
        <button type="button" className="cv-more" onClick={() => add()}>
          <Plus size={15} aria-hidden /> {addLabel}
        </button>
      )}
    </div>
  )
}

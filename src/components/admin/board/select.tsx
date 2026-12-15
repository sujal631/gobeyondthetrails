'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, CheckSquare, Trash2, X } from 'lucide-react'
import { api } from '../studio/api'

export type Thing = { id: number; name: string }
/** Things to say before deleting, and any that must be kept. */
export type Caution = { notes: string[]; keep?: number[] }

/** Ticking several items in a list. */
export function useSelect() {
  const [on, setOn] = useState(false)
  const [ids, setIds] = useState<number[]>([])
  return {
    on,
    ids,
    has: (id: number) => ids.includes(id),
    pick: (id: number) => setIds((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id])),
    set: setIds,
    start: () => setOn(true),
    stop: () => {
      setOn(false)
      setIds([])
    },
  }
}
export type Selection = ReturnType<typeof useSelect>

export const SelectButton = ({ sel }: { sel: Selection }) => (
  <button type="button" className="st-btn" aria-pressed={sel.on} onClick={sel.on ? sel.stop : sel.start}>
    {sel.on ? <X size={15} aria-hidden /> : <CheckSquare size={15} aria-hidden />} {sel.on ? 'Stop selecting' : 'Select'}
  </button>
)

export const Tick = ({ on }: { on: boolean }) => (
  <span className="bd-tick" data-on={on} aria-hidden>
    {on && <Check size={14} />}
  </span>
)

export type Action = { label: string; icon?: React.ReactNode; run: (chosen: Thing[]) => Promise<void> | void }

/**
 * The bar that appears while selecting: what is ticked, what can be done with it.
 * Deleting always asks first, naming what goes and what else it affects.
 */
export function SelectBar({
  sel,
  shown,
  things,
  collection,
  noun,
  actions = [],
  caution,
  onDeleted,
  into,
}: {
  sel: Selection
  /** Ids in view now, for "Select all". */
  shown: number[]
  things: Thing[]
  collection: string
  noun: [string, string]
  actions?: Action[]
  caution?: (ids: number[]) => Promise<Caution>
  onDeleted: (ids: number[]) => void
  /** Where the bar goes, when the list is inside a window. Otherwise the page. */
  into?: HTMLElement | null
}) {
  const [asking, setAsking] = useState<Thing[] | null>(null)
  const [busy, setBusy] = useState('')
  const [message, setMessage] = useState('')
  if (!sel.on) return null
  const chosen = things.filter((t) => sel.has(t.id))
  const count = (n: number) => `${n} ${noun[n === 1 ? 0 : 1]}`
  const all = shown.length > 0 && shown.every((id) => sel.has(id))

  return createPortal(
    <>
      <div className="bd-bar" role="toolbar" aria-label="Selected items">
        <b>{chosen.length ? `${chosen.length} selected` : 'Tap to select'}</b>
        <button type="button" className="st-btn" onClick={() => sel.set(all ? [] : shown)}>
          {all ? 'Clear' : `Select all ${shown.length}`}
        </button>
        {actions.map((a) => (
          <button
            type="button"
            key={a.label}
            className="st-btn"
            disabled={!chosen.length || Boolean(busy)}
            onClick={async () => {
              setMessage('')
              setBusy(a.label)
              try {
                await a.run(chosen)
              } catch (e) {
                setMessage((e as Error).message)
              }
              setBusy('')
            }}
          >
            {a.icon} {busy === a.label ? 'Working…' : a.label}
          </button>
        ))}
        <button type="button" className="st-btn bd-danger" disabled={!chosen.length || Boolean(busy)} onClick={() => setAsking(chosen)}>
          <Trash2 size={15} aria-hidden /> Delete
        </button>
        <button type="button" className="st-btn" onClick={sel.stop}>
          Done
        </button>
        {message && <p role="alert">{message}</p>}
      </div>
      {asking && (
        <Confirm
          chosen={asking}
          collection={collection}
          count={count}
          caution={caution}
          onClose={() => setAsking(null)}
          onDeleted={(ids) => {
            sel.set(sel.ids.filter((id) => !ids.includes(id)))
            onDeleted(ids)
          }}
        />
      )}
    </>,
    into ?? document.body,
  )
}

export function Confirm({ chosen, collection, count, caution, onClose, onDeleted }: { chosen: Thing[]; collection: string; count: (n: number) => string; caution?: (ids: number[]) => Promise<Caution>; onClose: () => void; onDeleted: (ids: number[]) => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [care, setCare] = useState<Caution | null>(caution ? null : { notes: [] })
  const [progress, setProgress] = useState<number | null>(null)
  const [failed, setFailed] = useState<string[] | null>(null)

  useEffect(() => {
    dialog.current?.showModal()
    caution?.(chosen.map((c) => c.id))
      .then(setCare)
      .catch(() => setCare({ notes: ['Could not check where these are used.'] }))
    // Checked once, for what was ticked when Delete was pressed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const going = chosen.filter((c) => !care?.keep?.includes(c.id))

  const remove = async () => {
    const gone: number[] = []
    const errors: string[] = []
    for (const [i, t] of going.entries()) {
      setProgress(i + 1)
      try {
        await api(`/api/${collection}/${t.id}`, { method: 'DELETE' })
        gone.push(t.id)
      } catch (e) {
        errors.push(`${t.name}: ${(e as Error).message}`)
      }
    }
    onDeleted(gone)
    setProgress(null)
    if (errors.length) setFailed(errors)
    else dialog.current?.close()
  }

  return (
    <dialog ref={dialog} className="bd-confirm" aria-labelledby="bd-confirm-title" onClose={onClose} onCancel={(e) => progress !== null && e.preventDefault()}>
      <h2 id="bd-confirm-title">{failed ? 'Some could not be deleted' : going.length ? `Delete ${count(going.length)}?` : 'Nothing to delete'}</h2>
      <ul>
        {(failed ?? going.map((g) => g.name)).map((line, i) => (
          <li key={i}>{line}</li>
        ))}
      </ul>
      {!care && <p>Checking what this affects…</p>}
      {!failed &&
        care?.notes.map((n) => (
          <p key={n} className="bd-note">
            {n}
          </p>
        ))}
      {!failed && going.length > 0 && <p>This cannot be undone.</p>}
      <div className="bd-actions">
        <button type="button" className="st-btn" autoFocus disabled={progress !== null} onClick={() => dialog.current?.close()}>
          {failed || !going.length ? 'Close' : 'Keep them'}
        </button>
        {!failed && going.length > 0 && (
          <button type="button" className="st-btn bd-danger" disabled={!care || progress !== null} onClick={remove}>
            <Trash2 size={15} aria-hidden /> {progress !== null ? `Deleting ${progress} of ${going.length}…` : `Delete ${count(going.length)}`}
          </button>
        )}
      </div>
    </dialog>
  )
}

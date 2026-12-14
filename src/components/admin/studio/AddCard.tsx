'use client'

import { useEffect, useRef, useState } from 'react'
import { api, send } from './api'
import { KINDS, type Kind } from './frameTools'
import { ACCEPT, uploadPhoto } from './photos'

type Ask = { name: string; label: string; type?: 'text' | 'textarea' | 'date' | 'number'; required?: boolean; hint?: string }

/** Only what a card needs. Everything else is added on its own page afterwards. */
const ASK: Record<Kind, Ask[]> = {
  trips: [
    { name: 'title', label: 'Trip name', required: true },
    { name: 'summary', label: 'One or two lines about it', type: 'textarea', required: true },
    { name: 'startDate', label: 'Starts', type: 'date', required: true },
    { name: 'endDate', label: 'Ends', type: 'date', required: true },
    { name: 'price', label: 'Price per person (USD)', type: 'number', required: true },
  ],
  posts: [
    { name: 'title', label: 'Story title', required: true },
    { name: 'excerpt', label: 'One or two lines about it', type: 'textarea' },
  ],
  destinations: [
    { name: 'name', label: 'Place name', required: true },
    { name: 'country', label: 'Country' },
    { name: 'intro', label: 'One or two lines about it', type: 'textarea' },
  ],
}

const NOTE: Record<Kind, string> = {
  trips: 'It appears on your site as “Coming soon”, so nobody can book it until you open it.',
  posts: 'It appears in your journal straight away. Write the story itself from its page.',
  destinations: 'It appears on your map and places list straight away.',
}

export function AddCard({ kind, onClose, onAdded }: { kind: Kind; onClose: () => void; onAdded: (path: string, label: string) => void }) {
  const [values, setValues] = useState<Record<string, string>>({})
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  const { one, base } = KINDS[kind]

  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  const add = async (e: React.FormEvent) => {
    e.preventDefault()
    if (values.startDate && values.endDate && values.endDate < values.startDate) return setError('The trip ends before it starts.')
    setBusy(true)
    setError('')
    let photo: number | undefined
    try {
      if (file) photo = (await uploadPhoto(file, values.title ?? values.name ?? '')).id
      const data: Record<string, unknown> = { ...values, heroImage: photo }
      if (kind === 'trips') Object.assign(data, { price: Number(values.price), status: 'coming-soon', bookingMode: 'enquiry' })
      if (kind !== 'destinations') data._status = 'published'
      const { doc } = await send(`/api/${kind}`, data)
      onAdded(`${base}/${doc.slug}`, values.title ?? values.name)
    } catch (err) {
      // Don't leave the photo behind for a card that was never made.
      if (photo) await api(`/api/media/${photo}`, { method: 'DELETE' }).catch(() => {})
      const message = (err as Error).message
      setError(/unique/i.test(message) ? `You already have a ${one} with that name.` : message)
      setBusy(false)
    }
  }

  return (
    <dialog ref={dialog} className="st-dialog" onClose={onClose} aria-labelledby="st-add-title">
      <form onSubmit={add}>
        <h2 id="st-add-title">Add a {one}</h2>
        {ASK[kind].map((f) => (
          <label key={f.name}>
            {f.label}
            {f.type === 'textarea' ? (
              <textarea rows={3} required={f.required} value={values[f.name] ?? ''} onChange={(e) => setValues((v) => ({ ...v, [f.name]: e.target.value }))} />
            ) : (
              <input type={f.type ?? 'text'} required={f.required} min={f.type === 'number' ? 0 : undefined} maxLength={f.type ? undefined : 120} value={values[f.name] ?? ''} onChange={(e) => setValues((v) => ({ ...v, [f.name]: e.target.value }))} />
            )}
          </label>
        ))}
        <label>
          Photo (you can add it later)
          <input type="file" accept={ACCEPT} onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        </label>
        <p>{NOTE[kind]}</p>
        {error && (
          <p className="st-error" role="alert">
            {error}
          </p>
        )}
        <div className="st-actions">
          <button type="button" className="st-btn" onClick={() => dialog.current?.close()}>
            Cancel
          </button>
          <button type="submit" className="st-btn st-primary" disabled={busy}>
            {busy ? 'Adding…' : 'Add to my site'}
          </button>
        </div>
      </form>
    </dialog>
  )
}

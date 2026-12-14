'use client'

import { useEffect, useState } from 'react'
import { useField, useFormFields } from '@payloadcms/ui'
import { CircleCheck, Flame, Leaf, Mountain, Sun, Tent, Waves } from 'lucide-react'
import { api } from '../studio/api'

type Option = string | { label: unknown; value: string }
type Props = { path: string; field: { label?: unknown; options?: Option[]; required?: boolean } }

const SYMBOLS: Record<string, typeof Sun> = { peak: Mountain, sun: Sun, tent: Tent, wave: Waves, leaf: Leaf, volcano: Flame }
const nice = (o: Option) => (typeof o === 'string' ? { value: o, label: o.length <= 3 ? o.toUpperCase() : o[0].toUpperCase() + o.slice(1) } : { value: o.value, label: String(o.label) })

/** Every option in sight, one tap to choose. */
export function Chips({ path, field, label, hints, look = 'chips' }: Props & { label?: string; hints?: Record<string, string>; look?: 'chips' | 'cards' | 'symbols' }) {
  const { value, setValue, showError, errorMessage } = useField<string | null>({ path })
  return (
    <fieldset className={`cv-block cv-choice cv-${look}`}>
      <legend className="cv-label">{label ?? String(field.label ?? '')}</legend>
      <div>
        {(field.options ?? []).map(nice).map((o) => {
          const Icon = look === 'symbols' ? SYMBOLS[o.value] : null
          const on = value === o.value
          return (
            <button type="button" key={o.value} aria-pressed={on} onClick={() => setValue(on && !field.required ? null : o.value)}>
              {Icon && <Icon size={20} aria-hidden />}
              <span>
                {o.label}
                {hints?.[o.value] && <small>{hints[o.value]}</small>}
              </span>
              {look === 'cards' && on && <CircleCheck size={18} aria-hidden />}
            </button>
          )
        })}
      </div>
      {showError && errorMessage && <p className="cv-problem">{errorMessage}</p>}
    </fieldset>
  )
}

/** A yes/no switch. */
export function Toggle({ path, label, help }: { path: string; label: string; help?: string }) {
  const { value, setValue } = useField<boolean>({ path })
  return (
    <button type="button" role="switch" aria-checked={Boolean(value)} className="cv-block cv-toggle" onClick={() => setValue(!value)}>
      <span>
        <b>{label}</b>
        {help && <small>{help}</small>}
      </span>
      <i aria-hidden />
    </button>
  )
}

/** Choose another record (a place, a trip) by its name. */
export function Pick({ path, label, collection, titleField = 'title' }: { path: string; label: string; collection: string; titleField?: string }) {
  const { value, setValue } = useField<number | null>({ path })
  const [list, setList] = useState<{ id: number; name: string }[]>([])
  useEffect(() => {
    api(`/api/${collection}?depth=0&limit=200&sort=${titleField}&draft=true`)
      .then((r) => setList((r.docs as Record<string, unknown>[]).map((d) => ({ id: Number(d.id), name: String(d[titleField] ?? 'Untitled') }))))
      .catch(() => {})
  }, [collection, titleField])
  const id = typeof value === 'object' && value ? (value as { id: number }).id : value
  return (
    <label className="cv-block cv-line">
      <span className="cv-label">{label}</span>
      <select value={id ?? ''} onChange={(e) => setValue(e.target.value ? Number(e.target.value) : null)}>
        <option value="">None</option>
        {list.map((d) => (
          <option key={d.id} value={d.id}>
            {d.name}
          </option>
        ))}
      </select>
    </label>
  )
}

/** A date, shown in words underneath so it can't be misread. */
export function DateCard({ path, label }: { path: string; label: string }) {
  const { value, setValue, showError, errorMessage } = useField<string | null>({ path })
  const day = typeof value === 'string' ? value.slice(0, 10) : ''
  return (
    <label className="cv-block cv-date">
      <span className="cv-label">{label}</span>
      <input type="date" value={day} onChange={(e) => setValue(e.target.value ? `${e.target.value}T00:00:00.000Z` : null)} onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()} />
      <small>{day ? new Date(`${day}T00:00:00Z`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : 'Not set'}</small>
      {showError && errorMessage && <p className="cv-problem">{errorMessage}</p>}
    </label>
  )
}

/** A big number with its unit. */
export function Stat({ path, label, unit, help }: { path: string; label: string; unit?: string; help?: string }) {
  const { value, setValue, showError, errorMessage } = useField<number | null>({ path })
  const currency = useFormFields(([f]) => f.currency?.value as string | undefined)
  return (
    <label className="cv-block cv-stat">
      <span className="cv-label">{label}</span>
      <span>
        {unit === 'money' && <i>{(currency ?? 'usd').toUpperCase()}</i>}
        <input type="number" inputMode="decimal" min={0} placeholder="–" value={value ?? ''} onChange={(e) => setValue(e.target.value === '' ? null : Number(e.target.value))} onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()} onWheel={(e) => e.currentTarget.blur()} />
        {unit && unit !== 'money' && <i>{unit}</i>}
      </span>
      {help && <small>{help}</small>}
      {showError && errorMessage && <p className="cv-problem">{errorMessage}</p>}
    </label>
  )
}

/** A number chosen by sliding. */
export function Slider({ path, label, min, max, step, unit }: { path: string; label: string; min: number; max: number; step: number; unit: string }) {
  const { value, setValue } = useField<number>({ path })
  const price = useFormFields(([f]) => Number(f.price?.value) || 0)
  const currency = useFormFields(([f]) => String(f.currency?.value ?? 'usd').toUpperCase())
  const v = value ?? min
  return (
    <label className="cv-block cv-slider">
      <span className="cv-label">
        {label} <b>{v}{unit}</b>
      </span>
      <input type="range" min={min} max={max} step={step} value={v} onChange={(e) => setValue(Number(e.target.value))} />
      {price > 0 && <small>{currency} {Math.round((price * v) / 100).toLocaleString('en-US')} is paid now</small>}
    </label>
  )
}

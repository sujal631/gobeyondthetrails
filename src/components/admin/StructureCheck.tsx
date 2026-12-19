'use client'

import { useState } from 'react'
import { useDocumentInfo, useFormFields } from '@payloadcms/ui'
import { checkStructure, type FormatKind } from '@/ai/format'

/**
 * Sidebar panel on stories, trips and places: is this page in the house format?
 * Live while editing; it never blocks saving. The AI writer drafts in the same
 * format, so a fresh AI draft should come up all green.
 */
export function StructureCheck() {
  const { collectionSlug } = useDocumentInfo()
  const { kind, body, days } = useFormFields(([f]) => ({
    kind: f.kind?.value as string | undefined,
    body: (collectionSlug === 'trips' ? f.description?.value : collectionSlug === 'destinations' ? f.guide?.value : f.content?.value) as unknown,
    days: f.days?.value as unknown,
  }))
  const [open, setOpen] = useState(false)

  const format: FormatKind =
    collectionSlug === 'trips'
      ? 'trip'
      : collectionSlug === 'destinations'
        ? 'destination'
        : (['story', 'guide', 'itinerary', 'gear'] as const).find((k) => k === kind) ?? 'story'

  // Day rows arrive as a count while the array field is collapsed; only real rows can be checked.
  const dayRows = Array.isArray(days) ? (days as { notes?: string | null }[]) : undefined
  const rows = checkStructure(format, body, dayRows)
  const missing = rows.filter((r) => !r.ok && r.required)
  const done = rows.filter((r) => r.ok).length

  return (
    <div className="st-structure" data-state={missing.length ? 'todo' : 'ok'}>
      <button type="button" className="st-structure__head" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <strong>Structure check</strong>
        <span>
          {missing.length ? `${missing.length} to add` : 'All in place'} · {done}/{rows.length}
        </span>
      </button>
      <ul className="st-structure__list">
        {rows.map((r) => (
          <li key={r.label} data-ok={r.ok} data-required={r.required}>
            <span aria-hidden>{r.ok ? '✓' : r.required ? '✕' : '·'}</span>
            <span>
              {r.label}
              {!r.required && !r.ok && <em> (optional)</em>}
              {open && !r.ok && <small>{r.hint}</small>}
            </span>
          </li>
        ))}
      </ul>
      {missing.length > 0 && !open && (
        <button type="button" className="st-structure__more" onClick={() => setOpen(true)}>
          Show what each section needs
        </button>
      )}
    </div>
  )
}

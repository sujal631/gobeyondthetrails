'use client'

import { useState } from 'react'
import { Check, ChevronDown } from 'lucide-react'

export type Group = { group: string; pages: { label: string; path: string }[] }

/** Choosing a page on a phone: a full list with room for a thumb, not a tiny menu. */
export function PagePicker({ groups, current, onPick }: { groups: Group[]; current: string; onPick: (path: string) => void }) {
  const [open, setOpen] = useState(false)
  const here = groups.flatMap((g) => g.pages).find((p) => p.path === current)
  return (
    <>
      <button type="button" className="st-btn st-pagebtn" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}>
        <span>{here?.label ?? 'Choose a page'}</span>
        <ChevronDown size={18} aria-hidden />
      </button>
      {open && (
        <div className="st-sheet" role="dialog" aria-modal="true" aria-label="Page to edit" onClick={() => setOpen(false)} onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}>
          <div className="st-sheet-card" onClick={(e) => e.stopPropagation()}>
            <header>
              <h2>Which page?</h2>
              <button type="button" className="st-btn" autoFocus onClick={() => setOpen(false)}>
                Close
              </button>
            </header>
            <div className="st-sheet-list">
              {groups.map(
                (g) =>
                  g.pages.length > 0 && (
                    <section key={g.group}>
                      <h3>{g.group}</h3>
                      {g.pages.map((p) => (
                        <button
                          type="button"
                          key={p.path}
                          aria-current={p.path === current ? 'page' : undefined}
                          onClick={() => {
                            setOpen(false)
                            onPick(p.path)
                          }}
                        >
                          {p.label}
                          {p.path === current && <Check size={18} aria-hidden />}
                        </button>
                      ))}
                    </section>
                  ),
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}

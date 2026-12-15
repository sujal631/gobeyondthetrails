'use client'

/* eslint-disable @next/next/no-img-element */
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ExternalLink, EyeOff, Globe, ImageOff, Plus, Search } from 'lucide-react'
import { send } from '../studio/api'
import { cautions } from './cautions'
import { SelectBar, SelectButton, Tick, useSelect, type Action, type Thing } from './select'
import type { Card, Filter } from './types'

/** A collection as picture cards: search, filter, open. */
export function CardBoard({ title, about, cards, filters, base, add }: { title: string; about: string; cards: Card[]; filters: Filter[]; base: string; add: string }) {
  const [query, setQuery] = useState('')
  const [tag, setTag] = useState('all')
  const sel = useSelect()
  const router = useRouter()
  const collection = base.split('/').pop()!
  const things: Thing[] = cards.map((c) => ({ id: c.id, name: c.title }))
  const q = query.trim().toLowerCase()
  const shown = cards.filter((c) => (tag === 'all' || c.tags.includes(tag)) && (!q || `${c.title} ${c.facts.join(' ')}`.toLowerCase().includes(q)))

  // Cards can also be put on the site, or taken off it, together.
  const setLive = (live: boolean) => async (chosen: Thing[]) => {
    const failed: string[] = []
    for (const c of chosen) await send(`/api/${collection}/${c.id}`, collection === 'destinations' ? { hidden: !live } : { _status: live ? 'published' : 'draft' }, 'PATCH').catch((e) => failed.push(`${c.name}: ${e.message}`))
    router.refresh()
    if (failed.length) throw new Error(failed.join(' · '))
    sel.stop()
  }
  const actions: Action[] = [
    { label: collection === 'destinations' ? 'Show' : 'Publish', icon: <Globe size={15} aria-hidden />, run: setLive(true) },
    { label: collection === 'destinations' ? 'Hide' : 'Take off site', icon: <EyeOff size={15} aria-hidden />, run: setLive(false) },
  ]

  return (
    <div className="bd" data-selecting={sel.on}>
      <header className="bd-head">
        <div>
          <h1>{title}</h1>
          <p>{about}</p>
        </div>
        <div className="bd-actions">
          <SelectButton sel={sel} />
          <Link className="st-btn st-primary" href={`${base}/create`}>
            <Plus size={16} aria-hidden /> {add}
          </Link>
        </div>
      </header>
      <div className="bd-tools">
        <div className="bd-chips" role="group" aria-label="Show">
          {[{ value: 'all', label: 'All' }, ...filters].map((f) => {
            const n = f.value === 'all' ? cards.length : cards.filter((c) => c.tags.includes(f.value)).length
            return (
              <button type="button" key={f.value} aria-pressed={tag === f.value} onClick={() => setTag(f.value)}>
                {f.label} <i>{n}</i>
              </button>
            )
          })}
        </div>
        <label className="bd-search">
          <Search size={16} aria-hidden />
          <input type="search" placeholder="Search" aria-label={`Search ${title}`} value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
      </div>

      <ul className="bd-cards">
        {shown.map((c) => (
          <li key={c.id}>
            <Link
              href={`${base}/${c.id}`}
              className="bd-card"
              aria-pressed={sel.on ? sel.has(c.id) : undefined}
              role={sel.on ? 'button' : undefined}
              onClick={(e) => {
                if (!sel.on) return
                e.preventDefault()
                sel.pick(c.id)
              }}
              onKeyDown={(e) => {
                if (!sel.on || e.key !== ' ') return
                e.preventDefault()
                sel.pick(c.id)
              }}
            >
              {sel.on && <Tick on={sel.has(c.id)} />}
              <span className="bd-picture">
                {c.image ? <img src={c.image} alt="" loading="lazy" style={{ objectPosition: c.focal }} /> : <ImageOff size={26} aria-label="No cover photo" />}
              </span>
              <span className="bd-body">
                <span className={`bd-badge bd-${c.badge.tone}`}>{c.badge.text}</span>
                <b>{c.title}</b>
                {c.facts.length > 0 && <small>{c.facts.join(' · ')}</small>}
                {c.note && <em>{c.note}</em>}
              </span>
            </Link>
            {c.view && !sel.on && (
              <a className="bd-view" href={c.view} target="_blank" rel="noreferrer" aria-label={`View ${c.title} on the site`} title="View on the site">
                <ExternalLink size={15} aria-hidden />
              </a>
            )}
          </li>
        ))}
        {!q && tag === 'all' && !sel.on && (
          <li className="bd-new">
            <Link href={`${base}/create`}>
              <Plus size={26} aria-hidden />
              <span>{add}</span>
            </Link>
          </li>
        )}
      </ul>
      {!shown.length && (q || tag !== 'all') && <p className="bd-empty">Nothing matches. Try another word or choose All.</p>}
      <SelectBar
        sel={sel}
        shown={shown.map((c) => c.id)}
        things={things}
        collection={collection}
        noun={collection === 'trips' ? ['trip', 'trips'] : collection === 'posts' ? ['story', 'stories'] : ['place', 'places']}
        actions={actions}
        caution={cautions[collection] ? (ids) => cautions[collection](ids, things) : undefined}
        onDeleted={() => router.refresh()}
      />
    </div>
  )
}

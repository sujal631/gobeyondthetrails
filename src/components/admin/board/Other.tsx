'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Copy, Download, Plus, Search } from 'lucide-react'
import { PhotoPicker } from '../studio/PhotoPicker'
import { SelectBar, SelectButton, Tick, useSelect, type Thing } from './select'

export const PhotoBoard = () => (
  <div className="bd">
    <header className="bd-head">
      <div>
        <h1>Photos</h1>
        <p>Your library. Click a photo to see it large; drag new ones anywhere onto it.</p>
      </div>
    </header>
    <PhotoPicker inline />
  </div>
)

type Person = { id: number; email: string; name: string; source: string; joined: string }

/** Spreadsheet programs run cells that start like a formula; a leading quote stops that. */
const cell = (v: string) => `"${v.replace(/^([=+\-@\t\r])/, "'$1").replace(/"/g, '""')}"`

export function SubscriberBoard({ people }: { people: Person[] }) {
  const [query, setQuery] = useState('')
  const [done, setDone] = useState('')
  const q = query.trim().toLowerCase()
  const shown = people.filter((p) => !q || `${p.email} ${p.name} ${p.source}`.toLowerCase().includes(q))
  const sel = useSelect()
  const router = useRouter()
  const things: Thing[] = people.map((p) => ({ id: p.id, name: p.email }))
  const only = (chosen: Thing[]) => people.filter((p) => chosen.some((c) => c.id === p.id))

  const copy = async (list: Person[]) => {
    await navigator.clipboard.writeText(list.map((p) => p.email).join(', '))
    setDone(`Copied ${list.length} address${list.length === 1 ? '' : 'es'}`)
  }
  const download = (list: Person[]) => {
    const rows = [['Email', 'First name', 'Signed up from', 'Joined'], ...list.map((p) => [p.email, p.name, p.source, p.joined])]
    const url = URL.createObjectURL(new Blob([rows.map((r) => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv' }))
    const a = Object.assign(document.createElement('a'), { href: url, download: 'subscribers.csv' })
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="bd">
      <header className="bd-head">
        <div>
          <h1>Subscribers</h1>
          <p>
            {people.length} {people.length === 1 ? 'person' : 'people'} on your newsletter list.
          </p>
        </div>
        <div className="bd-actions">
          <SelectButton sel={sel} />
          <button type="button" className="st-btn" onClick={() => copy(shown)} disabled={!shown.length}>
            <Copy size={15} aria-hidden /> Copy emails
          </button>
          <button type="button" className="st-btn st-primary" onClick={() => download(shown)} disabled={!shown.length}>
            <Download size={15} aria-hidden /> Download list
          </button>
        </div>
      </header>
      <div className="bd-tools">
        <span role="status">{done}</span>
        <label className="bd-search">
          <Search size={16} aria-hidden />
          <input type="search" placeholder="Search" aria-label="Search subscribers" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
      </div>
      {shown.length ? (
        <ul className="bd-people">
          {shown.map((p) => (
            <li key={p.id} data-picked={sel.has(p.id)} onClick={() => sel.on && sel.pick(p.id)}>
              {sel.on ? (
                <button type="button" className="bd-tickbox" aria-pressed={sel.has(p.id)} aria-label={`Select ${p.email}`}>
                  <Tick on={sel.has(p.id)} />
                </button>
              ) : (
                <span aria-hidden>{(p.name || p.email)[0].toUpperCase()}</span>
              )}
              <Link href={`/admin/collections/subscribers/${p.id}`} onClick={(e) => sel.on && e.preventDefault()}>
                <b>{p.name || p.email}</b>
                {p.name && <small>{p.email}</small>}
              </Link>
              <small>{p.source}</small>
              <time>{p.joined}</time>
            </li>
          ))}
        </ul>
      ) : (
        <p className="bd-empty">{people.length ? 'Nobody matches.' : 'No sign-ups yet. They arrive from the form in your site’s footer.'}</p>
      )}
      <SelectBar
        sel={sel}
        shown={shown.map((p) => p.id)}
        things={things}
        collection="subscribers"
        noun={['subscriber', 'subscribers']}
        actions={[
          { label: 'Copy emails', icon: <Copy size={15} aria-hidden />, run: (c) => copy(only(c)) },
          { label: 'Download', icon: <Download size={15} aria-hidden />, run: (c) => download(only(c)) },
        ]}
        onDeleted={() => router.refresh()}
      />
    </div>
  )
}

export type Member = { id: number; email: string; name: string; you: boolean }

/** The people who can sign in. You can't remove yourself. */
export function UserBoard({ members }: { members: Member[] }) {
  const sel = useSelect()
  const router = useRouter()
  const others = members.filter((m) => !m.you)
  return (
    <div className="bd">
      <header className="bd-head">
        <div>
          <h1>People</h1>
          <p>Everyone who can sign in here. Each of them can change anything on your site.</p>
        </div>
        <div className="bd-actions">
          {others.length > 0 && <SelectButton sel={sel} />}
          <Link className="st-btn st-primary" href="/admin/collections/users/create">
            <Plus size={16} aria-hidden /> Add a person
          </Link>
        </div>
      </header>
      <ul className="bd-people">
        {members.map((m) => (
          <li key={m.id} data-picked={sel.has(m.id)} onClick={() => sel.on && !m.you && sel.pick(m.id)}>
            {sel.on && !m.you ? (
              <button type="button" className="bd-tickbox" aria-pressed={sel.has(m.id)} aria-label={`Select ${m.email}`}>
                <Tick on={sel.has(m.id)} />
              </button>
            ) : (
              <span aria-hidden>{(m.name || m.email)[0].toUpperCase()}</span>
            )}
            <Link href={m.you ? '/admin/account' : `/admin/collections/users/${m.id}`} onClick={(e) => sel.on && e.preventDefault()}>
              <b>{m.name || m.email}</b>
              {m.name && <small>{m.email}</small>}
            </Link>
            <small>{m.you ? 'You' : ''}</small>
            <time />
          </li>
        ))}
      </ul>
      <SelectBar
        sel={sel}
        shown={others.map((m) => m.id)}
        things={others.map((m) => ({ id: m.id, name: m.name ? `${m.name} (${m.email})` : m.email }))}
        collection="users"
        noun={['person', 'people']}
        caution={async () => ({ notes: ['They will no longer be able to sign in.'] })}
        onDeleted={() => router.refresh()}
      />
    </div>
  )
}

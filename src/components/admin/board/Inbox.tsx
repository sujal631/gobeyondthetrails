'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Check, Mail, RotateCcw } from 'lucide-react'
import { send } from '../studio/api'
import { SelectBar, SelectButton, Tick, useSelect, type Thing } from './select'

export type Message = { id: number; name: string; email: string; subject: string; text: string; at: string; open: boolean; status?: string; link?: string | null; facts: string[] }

const BOOKING_STATES = [
  ['enquiry', 'Enquiry'],
  ['pending', 'Awaiting payment'],
  ['deposit-paid', 'Deposit paid'],
  ['paid', 'Paid in full'],
  ['cancelled', 'Cancelled'],
]
const when = (v: string) => new Date(v).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })

/** Messages and bookings read like an inbox. */
export function Inbox({ kind, items }: { kind: 'messages' | 'bookings'; items: Message[] }) {
  const router = useRouter()
  const [list, setList] = useState(items)
  const [tab, setTab] = useState<'open' | 'all'>(items.some((i) => i.open) ? 'open' : 'all')
  const [chosen, setChosen] = useState<number | null>(null)
  const [error, setError] = useState('')
  const shown = list.filter((i) => tab === 'all' || i.open)
  const item = shown.find((i) => i.id === chosen) ?? shown[0]
  const collection = kind === 'messages' ? 'inquiries' : 'bookings'
  const sel = useSelect()
  const things: Thing[] = list.map((i) => ({ id: i.id, name: `${i.name}: ${i.subject}` }))

  const change = async (id: number, data: Record<string, unknown>, after: Partial<Message>) => {
    setError('')
    try {
      await send(`/api/${collection}/${id}`, data, 'PATCH')
      setList((l) => l.map((i) => (i.id === id ? { ...i, ...after } : i)))
      router.refresh()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  return (
    <div className="bd">
      <header className="bd-head">
        <div>
          <h1>{kind === 'messages' ? 'Messages' : 'Bookings'}</h1>
          <p>{kind === 'messages' ? 'From the Work with me page.' : 'Trip requests and deposits from your website.'}</p>
        </div>
        {list.length > 0 && <SelectButton sel={sel} />}
      </header>
      <div className="bd-tools">
        <div className="bd-chips" role="group" aria-label="Show">
          <button type="button" aria-pressed={tab === 'open'} onClick={() => setTab('open')}>
            Waiting for you <i>{list.filter((i) => i.open).length}</i>
          </button>
          <button type="button" aria-pressed={tab === 'all'} onClick={() => setTab('all')}>
            All <i>{list.length}</i>
          </button>
        </div>
      </div>

      {!item ? (
        <p className="bd-empty">{list.length ? 'You’ve answered everything.' : `Nothing yet. New ${kind} from your website appear here.`}</p>
      ) : (
        <div className="bd-inbox">
          <ul>
            {shown.map((i) => (
              <li key={i.id}>
                <button type="button" aria-pressed={sel.on ? sel.has(i.id) : i.id === item.id} onClick={() => (sel.on ? sel.pick(i.id) : setChosen(i.id))}>
                  <span>
                    {sel.on && <Tick on={sel.has(i.id)} />}
                    {i.open && <u aria-label="Waiting" />}
                    <b>{i.name}</b>
                    <time>{when(i.at)}</time>
                  </span>
                  <small>{i.subject}</small>
                  <em>{i.text}</em>
                </button>
              </li>
            ))}
          </ul>
          <article key={item.id}>
            <h2>{item.subject}</h2>
            <p className="bd-from">
              <b>{item.name}</b> · <a href={`mailto:${item.email}`}>{item.email}</a> · {when(item.at)}
            </p>
            {item.facts.length > 0 && <p className="bd-facts">{item.facts.join(' · ')}</p>}
            <p className="bd-text">{item.text || 'No message was added.'}</p>
            {item.link && /^https:\/\//.test(item.link) && (
              <p>
                <a href={item.link} target="_blank" rel="noreferrer noopener nofollow">
                  {item.link}
                </a>
              </p>
            )}
            {kind === 'bookings' && (
              <div className="bd-chips" role="group" aria-label="Where this booking stands">
                {BOOKING_STATES.map(([value, label]) => (
                  <button type="button" key={value} aria-pressed={item.status === value} onClick={() => change(item.id, { status: value }, { status: value, open: value === 'enquiry' || value === 'pending' })}>
                    {label}
                  </button>
                ))}
              </div>
            )}
            <div className="bd-actions">
              <a className="st-btn st-primary" href={`mailto:${item.email}?subject=${encodeURIComponent(`Re: ${item.subject}`)}`}>
                <Mail size={15} aria-hidden /> Reply by email
              </a>
              {kind === 'messages' && (
                <button type="button" className="st-btn" onClick={() => change(item.id, { handled: item.open }, { open: !item.open })}>
                  {item.open ? <Check size={15} aria-hidden /> : <RotateCcw size={15} aria-hidden />} {item.open ? 'Mark as answered' : 'Mark as waiting'}
                </button>
              )}
              <Link className="st-btn" href={`/admin/collections/${collection}/${item.id}`}>
                Full record
              </Link>
            </div>
            {error && <p className="bd-error">{error}</p>}
          </article>
        </div>
      )}
      <SelectBar
        sel={sel}
        shown={shown.map((i) => i.id)}
        things={things}
        collection={collection}
        noun={kind === 'messages' ? ['message', 'messages'] : ['booking', 'bookings']}
        actions={
          kind === 'messages'
            ? [
                {
                  label: 'Mark as answered',
                  icon: <Check size={15} aria-hidden />,
                  run: async (chosen) => {
                    for (const c of chosen) await change(c.id, { handled: true }, { open: false })
                    sel.stop()
                  },
                },
              ]
            : []
        }
        onDeleted={(ids) => {
          setList((l) => l.filter((i) => !ids.includes(i.id)))
          router.refresh()
        }}
      />
    </div>
  )
}

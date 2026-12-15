import Link from 'next/link'
import { Eye, Images, PenLine, Pencil, Route } from 'lucide-react'
import type { AdminViewServerProps } from 'payload'
import type { Inquiry, Booking, Post, Trip, Visit } from '@/payload-types'
import { visitDay, visitorsIn } from '@/lib/visits'

/**
 * The Studio home. Everything here is real data, read with the signed-in
 * user's own permissions (overrideAccess: false).
 */
const day = (v?: string | null) => (v ? new Date(v).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }) : '')
const ago = (v: string) => {
  const mins = Math.max(0, Math.round((Date.now() - new Date(v).getTime()) / 60000))
  if (mins < 60) return `${mins || 1} min ago`
  if (mins < 60 * 24) return `${Math.round(mins / 60)} h ago`
  const d = Math.round(mins / 1440)
  return d === 1 ? 'yesterday' : `${d} days ago`
}
const facts = (doc: unknown) => (JSON.stringify(doc).match(/\[\[CHECK/g) ?? []).length
const list = 'st-rows'

type Item = { key: string; tone: 'ember' | 'moss' | 'open'; title: string; sub: string; href: string; action: string; when: string }

export async function Dashboard({ initPageResult }: AdminViewServerProps) {
  const { payload, user } = initPageResult.req
  if (!user) return null
  const as = { user, overrideAccess: false, depth: 0 } as const
  const now = new Date()
  const weekAgo = new Date(now.getTime() - 7 * 864e5).toISOString()

  const [enquiries, bookings, draftPosts, draftTrips, livePosts, subscribers, newSubscribers, departures, visits, settings] = await Promise.all([
    payload.find({ ...as, collection: 'inquiries', where: { handled: { not_equals: true } }, sort: '-createdAt', limit: 6 }),
    payload.find({ ...as, collection: 'bookings', where: { status: { in: ['enquiry', 'pending'] } }, sort: '-createdAt', limit: 6, depth: 1 }),
    payload.find({ ...as, collection: 'posts', where: { _status: { equals: 'draft' } }, draft: true, sort: '-updatedAt', limit: 4 }),
    payload.find({ ...as, collection: 'trips', where: { _status: { equals: 'draft' } }, draft: true, sort: '-updatedAt', limit: 3 }),
    payload.count({ ...as, collection: 'posts', where: { _status: { equals: 'published' } } }),
    payload.count({ ...as, collection: 'subscribers' }),
    payload.count({ ...as, collection: 'subscribers', where: { createdAt: { greater_than: weekAgo } } }),
    payload.find({ ...as, collection: 'trips', where: { and: [{ _status: { equals: 'published' } }, { startDate: { greater_than: now.toISOString() } }] }, sort: 'startDate', limit: 4 }),
    payload.find({ ...as, collection: 'visits', where: { day: { greater_than: visitDay(new Date(now.getTime() - 30 * 864e5)) } }, limit: 40, pagination: false }),
    payload.findGlobal({ slug: 'settings', ...as }),
  ])

  const items: Item[] = [
    ...(enquiries.docs as Inquiry[]).map((q) => ({
      key: `q${q.id}`,
      tone: 'ember' as const,
      title: `${q.name} sent a message`,
      sub: (q.message ?? '').slice(0, 90),
      href: `/admin/collections/inquiries/${q.id}`,
      action: 'Open',
      when: q.createdAt,
    })),
    ...(bookings.docs as Booking[]).map((b) => ({
      key: `b${b.id}`,
      tone: 'moss' as const,
      title: `${b.name}: ${b.travelers ?? 1} × ${typeof b.trip === 'object' && b.trip ? b.trip.title : 'a trip'}`,
      sub: b.status === 'pending' ? 'Started paying, deposit not received' : 'Booking request',
      href: `/admin/collections/bookings/${b.id}`,
      action: 'Review',
      when: b.createdAt,
    })),
  ].sort((a, b) => b.when.localeCompare(a.when))
  const drafts: Item[] = [
    ...(draftPosts.docs as Post[]).map((p) => {
      const n = facts(p)
      return { key: `p${p.id}`, tone: 'open' as const, title: p.title || 'Untitled story', sub: n ? `Story draft · ${n} fact${n === 1 ? '' : 's'} still to check` : 'Story draft', href: `/admin/collections/posts/${p.id}`, action: 'Continue', when: p.updatedAt }
    }),
    ...(draftTrips.docs as Trip[]).map((t) => ({ key: `t${t.id}`, tone: 'open' as const, title: t.title || 'Untitled trip', sub: 'Trip draft', href: `/admin/collections/trips/${t.id}`, action: 'Continue', when: t.updatedAt })),
  ]

  // The last 30 days, oldest first, with quiet days as zeros.
  const byDay = new Map((visits.docs as Visit[]).map((v) => [v.day, v]))
  const month = Array.from({ length: 30 }, (_, i) => {
    const at = new Date(now.getTime() - (29 - i) * 864e5)
    const v = byDay.get(visitDay(at))
    return { date: day(`${visitDay(at)}T00:00:00Z`), fresh: v?.newVisitors ?? 0, all: v?.visitors ?? 0, gaps: (v?.gaps ?? {}) as Record<string, number> }
  })
  const periods = [
    { label: 'Today', ...visitorsIn(month, 1) },
    { label: '7 days', ...visitorsIn(month, 7) },
    { label: '30 days', ...visitorsIn(month, 30) },
  ]
  const chart = month.slice(-14)
  const tallest = Math.max(1, ...chart.map((d) => d.all))

  const waiting = enquiries.totalDocs + bookings.totalDocs
  const trips = departures.docs as Trip[]
  const next = trips[0]
  const name = settings.authorName?.split(' ')[0] || (user as { name?: string }).name?.split(' ')[0]

  const row = (i: Item) => (
    <li key={i.key}>
      <span className={`st-dot st-${i.tone}`} aria-hidden />
      <span className="st-text">
        <b>{i.title}</b>
        <small>
          {i.sub} · {ago(i.when)}
        </small>
      </span>
      <Link className="st-btn" href={i.href}>
        {i.action}
      </Link>
    </li>
  )

  return (
    <div className="st-dash">
      <header className="st-head" style={{ '--n': 0 } as React.CSSProperties}>
        <div>
          <h1>
            Namaste{name ? `, ${name}` : ''}. {waiting === 0 ? 'You’re all caught up.' : `${waiting} ${waiting === 1 ? 'thing needs' : 'things need'} you.`}
          </h1>
          <p>{waiting ? 'Replies first, then your next departure.' : 'A good day to write a story.'}</p>
        </div>
        <nav className="st-actions" aria-label="Quick actions">
          <Link className="st-btn" href="/admin/collections/posts/create">
            <PenLine aria-hidden /> New story
          </Link>
          <Link className="st-btn" href="/admin/collections/trips/create">
            <Route aria-hidden /> New trip
          </Link>
          {/* Phones only: adding photos is most of what gets done there. */}
          <Link className="st-btn st-phone" href="/admin/collections/media">
            <Images aria-hidden /> Photos
          </Link>
          <a className="st-btn" href="/" target="_blank" rel="noreferrer">
            <Eye aria-hidden /> View my site
          </a>
          <Link className="st-btn st-primary" href="/admin/edit-site">
            <Pencil aria-hidden /> Edit my site
          </Link>
        </nav>
      </header>

      <div className="st-stats" style={{ '--n': 1 } as React.CSSProperties}>
        <div className="st-next">
          <span className="st-fig">Next departure</span>
          <strong>{next ? day(next.startDate) : '—'}</strong>
          <small>{next?.title ?? 'No upcoming dates'}</small>
        </div>
        <Link href="/admin/collections/posts">
          <span className="st-fig">Stories live</span>
          <strong>{livePosts.totalDocs}</strong>
          <small>on your journal</small>
        </Link>
        <Link href="/admin/collections/subscribers">
          <span className="st-fig">Subscribers</span>
          <strong>{subscribers.totalDocs}</strong>
          <small>+{newSubscribers.totalDocs} this week</small>
        </Link>
        <Link href="/admin/collections/inquiries">
          <span className="st-fig">Messages</span>
          <strong>{enquiries.totalDocs}</strong>
          <small>not yet marked handled</small>
        </Link>
      </div>

      <section className="st-visitors" style={{ '--n': 1 } as React.CSSProperties} aria-labelledby="st-visitors">
        <header>
          <h2 id="st-visitors">Visitors</h2>
          <span className="st-fig st-key">
            <i /> New <i /> Returning
          </span>
        </header>
        <table>
          <thead>
            <tr>
              <td />
              {periods.map((p) => (
                <th key={p.label} scope="col" className="st-fig">
                  {p.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(
              [
                ['unique', 'Unique'],
                ['fresh', 'New'],
                ['returning', 'Returning'],
              ] as const
            ).map(([key, label]) => (
              <tr key={key}>
                <th scope="row">{label}</th>
                {periods.map((p) => (
                  <td key={p.label}>{p[key]}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <figure>
          <ol role="img" aria-label={`Visitors on each of the last 14 days: ${chart.map((d) => `${d.date}: ${d.fresh} new, ${d.all - d.fresh} returning`).join('; ')}`}>
            {chart.map((d) => (
              <li key={d.date} title={`${d.date}: ${d.fresh} new, ${d.all - d.fresh} returning`}>
                <i style={{ height: `${((d.all - d.fresh) / tallest) * 100}%` }} />
                <i style={{ height: `${(d.fresh / tallest) * 100}%` }} />
              </li>
            ))}
          </ol>
          <figcaption className="st-fig">
            <span>{chart[0].date}</span>
            <span>Today</span>
          </figcaption>
        </figure>
      </section>

      <div className="st-columns" style={{ '--n': 2 } as React.CSSProperties}>
        <section className="st-panel" aria-labelledby="st-inbox">
          <header>
            <h2 id="st-inbox">Inbox</h2>
            <span className="st-fig">{waiting} open</span>
          </header>
          {items.length ? (
            <ul className={list}>{items.slice(0, 6).map(row)}</ul>
          ) : (
            <p className="st-empty">No messages or booking requests are waiting. New ones from your website land here.</p>
          )}
          {drafts.length > 0 && (
            <>
              <header className="st-sub">
                <h2>Unfinished</h2>
              </header>
              <ul className={list}>{drafts.map(row)}</ul>
            </>
          )}
        </section>

        <aside className="st-proof">
          <span className="st-fig">Up next</span>
          {next ? (
            <>
              <h2>{next.title}</h2>
              <p>
                {day(next.startDate)}
                {typeof next.spotsLeft === 'number' ? ` · ${next.spotsLeft} spots left` : ''}
              </p>
              <Link className="st-btn" href={`/admin/collections/trips/${next.id}`}>
                Edit this trip
              </Link>
            </>
          ) : (
            <>
              <h2>No trip on the calendar.</h2>
              <p>Add dates and they show on your site.</p>
              <Link className="st-btn" href="/admin/collections/trips/create">
                Add a trip
              </Link>
            </>
          )}
          <svg viewBox="0 0 16 16" aria-hidden>
            <path d="M1 13 6 4l3 5 1.500-2.500L15 13z" />
          </svg>
        </aside>
      </div>

      {trips.length > 0 && (
        <section className="st-line" style={{ '--n': 3 } as React.CSSProperties} aria-label="Departures">
          <span className="st-fig">Departures</span>
          <ol>
            {trips.map((t) => {
              const filled = t.groupMax && typeof t.spotsLeft === 'number' ? Math.max(0, Math.min(1, (t.groupMax - t.spotsLeft) / t.groupMax)) : null
              return (
                <li key={t.id}>
                  <Link href={`/admin/collections/trips/${t.id}`}>
                    <span className="st-fig">{day(t.startDate)}</span>
                    <b>{t.title}</b>
                    <small>{typeof t.spotsLeft === 'number' ? `${t.spotsLeft} spots left` : 'Spots not set'}</small>
                    {filled !== null && (
                      <span className="st-meter">
                        <i style={{ width: `${filled * 100}%` }} />
                      </span>
                    )}
                  </Link>
                </li>
              )
            })}
          </ol>
        </section>
      )}
    </div>
  )
}

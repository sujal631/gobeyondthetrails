import { redirect } from 'next/navigation'
import type { ListViewServerProps } from 'payload'
import { regionName } from '@/lib/regions'
import type { Booking, Destination, Inquiry, Media, Post, Subscriber, Trip, User } from '@/payload-types'
import { CardBoard } from './CardBoard'
import { Inbox, type Message } from './Inbox'
import { PhotoBoard, SubscriberBoard, UserBoard } from './Other'
import type { Card } from './types'

/** Every board reads with the signed-in person's own permissions, and nobody else gets in. */
function signedIn({ payload, user }: ListViewServerProps) {
  if (!user) redirect('/admin/login')
  return { payload, as: { user, overrideAccess: false, depth: 1, pagination: false } as const }
}

const picture = (m: unknown) => {
  const p = typeof m === 'object' && m ? (m as Media) : null
  return { image: p?.sizes?.card?.url ?? p?.url ?? null, focal: `${p?.focalX ?? 50}% ${p?.focalY ?? 50}%` }
}
/** What visitors can see comes first; hidden ones sit together at the end. */
const hiddenLast = (cards: Card[]) => [...cards].sort((a, b) => Number(a.badge.tone === 'draft') - Number(b.badge.tone === 'draft'))
const day = (v?: string | null) => (v ? new Date(v).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : '')
const unchecked = (doc: unknown) => (JSON.stringify(doc).match(/\[\[\s*CHECK/gi) ?? []).length

export async function TripsBoard(props: ListViewServerProps) {
  const { payload, as } = signedIn(props)
  const { docs } = await payload.find({ ...as, collection: 'trips', draft: true, sort: 'startDate' })
  const state: Record<string, string> = { open: 'Open', 'coming-soon': 'Coming soon', waitlist: 'Waitlist', 'sold-out': 'Sold out', completed: 'Completed' }
  const cards: Card[] = (docs as Trip[]).map((t) => {
    const draft = t._status !== 'published'
    return {
      id: t.id,
      title: t.title || 'Untitled trip',
      ...picture(t.heroImage),
      badge: draft ? { text: 'Not on your site', tone: 'draft' } : { text: state[t.status] ?? t.status, tone: t.status === 'open' ? 'live' : t.status === 'sold-out' ? 'warn' : t.status === 'coming-soon' ? 'soon' : t.status === 'waitlist' ? 'wait' : 'muted' },
      facts: [day(t.startDate), t.price ? `${(t.currency ?? 'usd').toUpperCase()} ${t.price.toLocaleString('en-US')}` : '', t.country ?? ''].filter(Boolean),
      note: typeof t.spotsLeft === 'number' ? `${t.spotsLeft} spots left` : null,
      view: draft ? null : `/trips/${t.slug}`,
      tags: [draft ? 'draft' : t.status],
    }
  })
  return <CardBoard title="Trips" about="The group trips you sell, soonest first." add="New trip" base="/admin/collections/trips" cards={hiddenLast(cards)} filters={[{ value: 'open', label: 'Open' }, { value: 'coming-soon', label: 'Coming soon' }, { value: 'sold-out', label: 'Sold out' }, { value: 'completed', label: 'Completed' }, { value: 'draft', label: 'Drafts' }]} />
}

export async function PostsBoard(props: ListViewServerProps) {
  const { payload, as } = signedIn(props)
  const { docs } = await payload.find({ ...as, collection: 'posts', draft: true, sort: '-updatedAt' })
  const kinds: Record<string, string> = { story: 'Story', guide: 'Trek guide', itinerary: 'Itinerary', gear: 'Gear' }
  const cards: Card[] = (docs as Post[]).map((p) => {
    const draft = p._status !== 'published'
    const checks = unchecked(p.content)
    return {
      id: p.id,
      title: p.title || 'Untitled story',
      ...picture(p.heroImage),
      badge: draft ? { text: 'Draft', tone: 'draft' } : { text: 'Published', tone: 'live' },
      facts: [kinds[p.kind] ?? p.kind, p.country || (p.region ? regionName(p.region) : ''), day(p.publishedAt ?? p.updatedAt)].filter(Boolean),
      note: checks ? `${checks} fact${checks === 1 ? '' : 's'} to check` : p.featured ? 'Featured' : null,
      view: draft ? null : `/journal/${p.slug}`,
      tags: [p.kind, draft ? 'draft' : 'published'],
    }
  })
  return <CardBoard title="Journal" about="Your stories and guides, newest work first." add="New story" base="/admin/collections/posts" cards={hiddenLast(cards)} filters={[{ value: 'published', label: 'Published' }, { value: 'draft', label: 'Drafts' }, { value: 'story', label: 'Stories' }, { value: 'guide', label: 'Guides' }, { value: 'itinerary', label: 'Itineraries' }, { value: 'gear', label: 'Gear' }]} />
}

export async function PlacesBoard(props: ListViewServerProps) {
  const { payload, as } = signedIn(props)
  const { docs } = await payload.find({ ...as, collection: 'destinations', sort: 'name' })
  const places = docs as Destination[]
  const cards: Card[] = places.map((d) => ({
    id: d.id,
    title: d.name,
    ...picture(d.heroImage),
    badge: d.hidden ? { text: 'Hidden', tone: 'draft' } : typeof d.lat === 'number' ? { text: 'On the map', tone: 'live' } : { text: 'No map pin', tone: 'muted' },
    facts: [d.country ?? '', d.region ? regionName(d.region) : ''].filter(Boolean),
    view: d.hidden ? null : `/destinations/${d.slug}`,
    tags: [d.region ?? 'elsewhere', ...(d.hidden ? ['hidden'] : [])],
  }))
  const regions = [...new Set(places.map((d) => d.region ?? 'elsewhere'))].map((r) => ({ value: r, label: regionName(r) }))
  return <CardBoard title="Places" about="Everywhere you write about and travel to." add="New place" base="/admin/collections/destinations" cards={hiddenLast(cards)} filters={[...regions, { value: 'hidden', label: 'Hidden' }]} />
}

export async function MessagesBoard(props: ListViewServerProps) {
  const { payload, as } = signedIn(props)
  const { docs } = await payload.find({ ...as, collection: 'inquiries', sort: '-createdAt' })
  const kinds: Record<string, string> = { brand: 'Brand partnership', property: 'Tourism / property', 'custom-trip': 'Custom trip', hi: 'Saying hi' }
  const items: Message[] = (docs as Inquiry[]).map((q) => ({
    id: q.id,
    name: q.name,
    email: q.email,
    subject: kinds[q.type ?? ''] ?? 'Message',
    text: q.message,
    at: q.createdAt,
    open: !q.handled,
    link: q.link,
    facts: [],
  }))
  return <Inbox kind="messages" items={items} />
}

export async function BookingsBoard(props: ListViewServerProps) {
  const { payload, as } = signedIn(props)
  const { docs } = await payload.find({ ...as, collection: 'bookings', sort: '-createdAt' })
  const items: Message[] = (docs as Booking[]).map((b) => {
    const trip = typeof b.trip === 'object' && b.trip ? b.trip.title : 'A trip'
    const paid = b.payment?.amountPaid
    return {
      id: b.id,
      name: b.name,
      email: b.email,
      subject: trip,
      text: b.message ?? '',
      at: b.createdAt,
      open: ['enquiry', 'pending', null, undefined].includes(b.status),
      status: b.status ?? 'enquiry',
      facts: [`${b.travelers ?? 1} traveller${(b.travelers ?? 1) === 1 ? '' : 's'}`, b.phone ?? '', paid ? `${(b.payment?.currency ?? '').toUpperCase()} ${(paid / 100).toLocaleString('en-US')} paid` : ''].filter(Boolean),
    }
  })
  return <Inbox kind="bookings" items={items} />
}

export async function PhotosBoard(props: ListViewServerProps) {
  signedIn(props)
  return <PhotoBoard />
}

export async function SubscribersBoard(props: ListViewServerProps) {
  const { payload, as } = signedIn(props)
  const { docs } = await payload.find({ ...as, collection: 'subscribers', sort: '-createdAt' })
  return <SubscriberBoard people={(docs as Subscriber[]).map((s) => ({ id: s.id, email: s.email, name: s.firstName ?? '', source: s.source ?? '', joined: day(s.createdAt) }))} />
}

export async function UsersBoard(props: ListViewServerProps) {
  const { payload, as } = signedIn(props)
  const { docs } = await payload.find({ ...as, collection: 'users', sort: 'createdAt' })
  return <UserBoard members={(docs as User[]).map((u) => ({ id: u.id, email: u.email, name: u.name ?? '', you: u.id === props.user?.id }))} />
}

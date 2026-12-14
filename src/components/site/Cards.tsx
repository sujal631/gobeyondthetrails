import Image from 'next/image'
import Link from 'next/link'
import { CalendarDays, Mountain, Users } from 'lucide-react'
import { Arrow } from './Brand'
import type { Destination, Post, Trip } from '@/payload-types'
import { asMedia, dateRange, formatDate, kindLabel, mediaUrl, money, nights, regionLabel, statusLabel } from '@/lib/format'
import { ElevationProfile } from './ElevationProfile'
import { Peak, symbolFor, type SymbolName } from './Symbols'

/* ---------------------------------------------------------------- */

export function Img({
  media,
  size = 'card',
  className = '',
  sizes = '(min-width: 1024px) 50vw, 100vw',
  priority = false,
  fill = true,
}: {
  media: unknown
  size?: 'thumb' | 'card' | 'hero' | 'original'
  className?: string
  sizes?: string
  priority?: boolean
  fill?: boolean
}) {
  const m = asMedia(media)
  const src = mediaUrl(media, size)
  if (!m || !src) {
    return (
      <div className={`grid place-items-center bg-stone text-sand ${fill ? 'absolute inset-0' : ''} ${className}`}>
        <Peak className="h-1/4 w-auto" />
      </div>
    )
  }
  const fp = { x: m.focalX ?? 50, y: m.focalY ?? 50 }
  const zoom = Math.min(2.5, Math.max(1, m.zoom ?? 1))
  // Zooming around the focal point gives a photo room to be framed in both directions.
  const zoomed = zoom > 1 ? { transform: `scale(${zoom})`, transformOrigin: `${fp.x}% ${fp.y}%` } : null
  return fill ? (
    <Image
      src={src}
      alt={m.alt ?? ''}
      fill
      sizes={sizes}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : 'auto'}
      className={`object-cover ${className}`}
      style={{ objectPosition: `${fp.x}% ${fp.y}%`, ...zoomed }}
    />
  ) : (
    <Image
      src={src}
      alt={m.alt ?? ''}
      width={m.width ?? 1200}
      height={m.height ?? 800}
      sizes={sizes}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : 'auto'}
      className={className}
    />
  )
}

/* ---------------------------------------------------------------- */
/* Photo story card — 320×420 portrait with warm shade               */

export function StoryCard({ post, className = '' }: { post: Post; className?: string }) {
  return (
    <Link
      href={`/journal/${post.slug}`}
      className={`group relative flex h-[420px] w-[300px] shrink-0 flex-col justify-end overflow-hidden rounded-[24px] bg-forest p-6 text-cream sm:w-[320px] ${className}`}
    >
      <Img
        media={post.heroImage}
        sizes="320px"
        className="transition-transform duration-500 ease-[var(--ease-expo)] group-hover:scale-[1.04]"
      />
      <div className="shade-warm absolute inset-0" />
      <span className="eyebrow absolute left-5 top-5 rounded-lg bg-cream/90 px-2.5 py-1.5 text-[0.68rem] text-olive">
        {kindLabel[post.kind] ?? 'Story'}
      </span>
      <div className="relative">
        <h3 className="display text-2xl leading-[1.15]">{post.title}</h3>
        <div className="mt-3 flex items-end justify-between gap-4 text-sm text-cream/85">
          <span>
            {[post.country, post.region && regionLabel[post.region]].filter(Boolean).join(' · ')}
          </span>
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[12px] bg-cream/15 backdrop-blur-sm transition-[background-color,color] duration-200 group-hover:bg-cream group-hover:text-olive">
            <Arrow dir="up-right" className="h-5 w-5 transition-transform duration-200 group-hover:-translate-y-px group-hover:translate-x-px" />
          </span>
        </div>
      </div>
    </Link>
  )
}

/* ---------------------------------------------------------------- */
/* Compact list card for the journal index                            */

export function PostRow({ post }: { post: Post }) {
  return (
    <Link href={`/journal/${post.slug}`} className="group grid gap-4 sm:grid-cols-[220px_1fr] sm:gap-6">
      <div className="relative aspect-[4/3] overflow-hidden rounded-[20px] bg-stone">
        <Img media={post.heroImage} size="card" sizes="(min-width: 640px) 220px, 100vw" className="transition-transform duration-500 group-hover:scale-[1.04]" />
      </div>
      <div className="self-center">
        <p className="eyebrow text-ember-ink">
          {kindLabel[post.kind]} {post.country ? `· ${post.country}` : ''}
        </p>
        <h3 className="display mt-2 text-2xl leading-tight group-hover:text-moss">{post.title}</h3>
        {post.excerpt && <p className="mt-2 line-clamp-2 text-earth">{post.excerpt}</p>}
      </div>
    </Link>
  )
}

/* ---------------------------------------------------------------- */
/* Trip card                                                          */

const statusStyle: Record<string, string> = {
  open: 'bg-citron text-olive',
  'coming-soon': 'bg-lavender text-violet-ink',
  waitlist: 'bg-peach text-ember-ink',
  'sold-out': 'bg-stone text-earth',
  completed: 'bg-stone text-earth',
}

export function TripCard({
  trip,
  priority = false,
  className = '',
  style,
}: {
  trip: Trip
  priority?: boolean
  className?: string
  style?: React.CSSProperties
}) {
  const few = trip.status === 'open' && typeof trip.spotsLeft === 'number' && trip.spotsLeft > 0 && trip.spotsLeft <= 4
  const high = Math.max(0, ...(trip.days ?? []).map((d) => d.altitudeM ?? 0))
  const where = [trip.country, trip.region && regionLabel[trip.region]].filter(Boolean).join(' · ')
  return (
    // Five rows on a shared subgrid (photo · place · title · facts · price), so
    // titles, fact lists and prices line up across a row of cards whatever their length.
    <Link
      href={`/trips/${trip.slug}`}
      style={style}
      className={`group row-span-5 grid grid-rows-subgrid gap-y-0 overflow-hidden rounded-[24px] border-[1.5px] border-edge bg-card transition-[translate,box-shadow,border-color] duration-300 ease-[var(--ease-expo)] hover:-translate-y-1 hover:border-sage hover:shadow-[0_16px_40px_rgb(64_72_35/0.14)] ${className}`}
    >
      <div className="relative aspect-[5/4] overflow-hidden bg-stone">
        <Img media={trip.heroImage} sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw" priority={priority} className="transition-transform duration-700 ease-[var(--ease-expo)] group-hover:scale-[1.04]" />
        <span className={`eyebrow absolute left-4 top-4 rounded-lg px-2.5 py-1.5 text-[0.68rem] ${statusStyle[trip.status]}`}>
          {few ? `${trip.spotsLeft} ${trip.spotsLeft === 1 ? 'spot' : 'spots'} left` : statusLabel[trip.status]}
        </span>
        <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/35 to-transparent" />
        <ElevationProfile days={trip.days ?? []} variant="mini" tone="cream" className="absolute inset-x-0 bottom-0 h-16 w-full" />
      </div>
      <p className="eyebrow truncate px-6 pt-6 text-earth">{where || '\u00a0'}</p>
      <h3 className="display line-clamp-2 min-h-[4.25rem] px-6 pt-2 text-2xl leading-tight">{trip.title}</h3>
      <ul className="grid min-h-[5.75rem] content-start gap-2 px-6 pt-4 text-sm text-earth">
        <li className="flex items-center gap-2">
          <CalendarDays className="h-4 w-4 shrink-0 text-moss" aria-hidden />
          {dateRange(trip.startDate, trip.endDate)} · {nights(trip.startDate, trip.endDate) + 1} days
        </li>
        {high > 0 && (
          <li className="flex items-center gap-2">
            <Mountain className="h-4 w-4 shrink-0 text-moss" aria-hidden />
            High point {high.toLocaleString('en-US')} m
          </li>
        )}
        <li className="flex items-center gap-2">
          <Users className="h-4 w-4 shrink-0 text-moss" aria-hidden />
          {trip.groupMin}–{trip.groupMax} travellers
        </li>
      </ul>
      <div className="flex items-end justify-between self-end px-6 pb-6 pt-6">
        <p>
          <span className="text-sm text-earth">from </span>
          <span className="display text-2xl">{money(trip.price, trip.currency ?? 'usd')}</span>
        </p>
        <span className="grid h-11 w-11 place-items-center rounded-[14px] bg-stone text-olive transition-colors duration-200 group-hover:bg-moss group-hover:text-paper">
          <Arrow dir="up-right" className="h-5 w-5 transition-transform duration-200 group-hover:-translate-y-px group-hover:translate-x-px" />
        </span>
      </div>
    </Link>
  )
}

/** Grid for trip cards; rows are shared so cards line up. */
export function TripGrid({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`grid gap-x-5 gap-y-8 md:grid-cols-2 lg:grid-cols-3 ${className}`}>{children}</div>
}

/* ---------------------------------------------------------------- */
/* Destination symbol tile — 250px square, tilts on hover             */

/** All tiles look the same at rest; hover gives the tilt and colour. (No permanent highlight — it read as 'selected'.) */
export function DestinationTile({ dest }: { dest: Destination }) {
  const Sym = symbolFor[(dest.symbol as SymbolName) ?? 'peak'] ?? Peak
  return (
    <Link
      href={`/destinations/${dest.slug}`}
      className={`group flex aspect-square w-[220px] shrink-0 flex-col justify-between rounded-[12px] p-5 transition-[rotate,scale,background-color,color] duration-300 ease-[var(--ease-expo)] hover:-rotate-2 hover:scale-[1.04] hover:bg-moss hover:text-paper sm:w-[250px] bg-stone text-olive`}
    >
      <Sym className="h-24 w-auto self-start" />
      <div className="flex items-end justify-between gap-2">
        <div>
          <p className="display text-2xl leading-tight">{dest.name}</p>
          {dest.country && <p className="text-sm opacity-80">{dest.country}</p>}
        </div>
        <Arrow dir="up-right" className="h-6 w-6 shrink-0 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
      </div>
    </Link>
  )
}

/* ---------------------------------------------------------------- */

export function SectionHead({
  eyebrow,
  title,
  note,
  children,
  className = '',
}: {
  eyebrow?: React.ReactNode
  title: React.ReactNode
  note?: React.ReactNode
  children?: React.ReactNode
  className?: string
}) {
  return (
    <div className={`reveal section-head flex flex-col gap-5 md:flex-row md:items-end md:justify-between ${className}`}>
      <div className="max-w-2xl">
        {eyebrow && <p className="eyebrow text-ember-ink">{eyebrow}</p>}
        <h2 className="display mt-3 text-[2.1rem] leading-[1.08] md:text-[2.6rem]">{title}</h2>
        {note && <p className="hand mt-2 -rotate-2 text-[1.7rem] text-violet-ink">{note}</p>}
      </div>
      {children}
    </div>
  )
}

/* ---------------------------------------------------------------- */
/* Journal cards                                                      */

const postMeta = (post: Post) =>
  [kindLabel[post.kind] ?? 'Story', post.country].filter(Boolean).join(' · ')

/** Standard journal card. Fixed two-line title and excerpt, so cards in a row line up. */
export function JournalCard({ post, className = '', style }: { post: Post; className?: string; style?: React.CSSProperties }) {
  return (
    <Link href={`/journal/${post.slug}`} style={style} className={`group flex h-full flex-col ${className}`}>
      <div className="relative aspect-[4/3] overflow-hidden rounded-[24px] bg-stone">
        <Img media={post.heroImage} sizes="(min-width: 1024px) 30vw, (min-width: 640px) 50vw, 100vw" className="transition-transform duration-700 ease-[var(--ease-expo)] group-hover:scale-[1.05]" />
        <span className="eyebrow absolute left-4 top-4 rounded-lg bg-cream/90 px-2.5 py-1.5 text-[0.68rem] text-olive">
          {kindLabel[post.kind] ?? 'Story'}
        </span>
        <span className="absolute bottom-4 right-4 grid h-11 w-11 translate-y-2 place-items-center rounded-[14px] bg-cream text-olive opacity-0 transition-[opacity,translate] duration-300 ease-[var(--ease-expo)] group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100">
          <Arrow dir="up-right" className="h-5 w-5" />
        </span>
      </div>
      <p className="eyebrow mt-5 text-ember-ink">
        {[post.country, post.region && regionLabel[post.region]].filter(Boolean).join(' · ') || ' '}
      </p>
      <h3 className="display mt-2 line-clamp-2 min-h-[2.3em] text-[1.45rem] leading-[1.15] transition-colors group-hover:text-moss">{post.title}</h3>
      <p className="mt-2 line-clamp-2 min-h-[3.1em] text-earth">{post.excerpt}</p>
      <p className="mt-auto pt-4 text-sm text-earth">{formatDate(post.publishedAt)}</p>
    </Link>
  )
}

/** Wide feature card: photo fills the card, words sit on a warm shade. */
export function FeatureStoryCard({ post, className = '', style }: { post: Post; className?: string; style?: React.CSSProperties }) {
  return (
    <Link
      href={`/journal/${post.slug}`}
      style={style}
      className={`group relative isolate flex min-h-[420px] flex-col justify-end overflow-hidden rounded-[24px] bg-forest p-6 text-cream md:p-10 ${className}`}
    >
      <Img media={post.heroImage} size="hero" sizes="(min-width: 1024px) 66vw, 100vw" className="-z-10 transition-transform duration-700 ease-[var(--ease-expo)] group-hover:scale-[1.04]" />
      <div className="shade-warm absolute inset-0 -z-10" />
      <span className="eyebrow absolute left-5 top-5 rounded-lg bg-cream/90 px-2.5 py-1.5 text-[0.68rem] text-olive md:left-8 md:top-8">
        {postMeta(post)}
      </span>
      <div className="max-w-2xl">
        <h3 className="display text-3xl leading-[1.08] md:text-[2.6rem]">{post.title}</h3>
        {post.excerpt && <p className="mt-3 line-clamp-2 max-w-xl text-cream/85 md:text-lg">{post.excerpt}</p>}
        <p className="mt-6 inline-flex items-center gap-2 font-bold">
          Read the story <Arrow className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
        </p>
      </div>
    </Link>
  )
}

/* ---------------------------------------------------------------- */
/* Destination photo card: photo, symbol badge, live counts.          */

export function DestinationCard({
  dest,
  trips = 0,
  stories = 0,
  className = '',
  style,
}: {
  dest: Destination
  trips?: number
  stories?: number
  className?: string
  style?: React.CSSProperties
}) {
  const Sym = symbolFor[(dest.symbol as SymbolName) ?? 'peak'] ?? Peak
  const counts = [trips > 0 && `${trips} ${trips === 1 ? 'trip' : 'trips'}`, stories > 0 && `${stories} ${stories === 1 ? 'story' : 'stories'}`].filter(Boolean)
  return (
    <Link href={`/destinations/${dest.slug}`} style={style} className={`group flex h-full flex-col ${className}`}>
      <div className="relative aspect-[4/3] overflow-hidden rounded-[24px] bg-stone">
        <Img media={dest.heroImage} sizes="(min-width: 1024px) 30vw, (min-width: 640px) 50vw, 100vw" className="transition-transform duration-700 ease-[var(--ease-expo)] group-hover:scale-[1.05]" />
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/45 to-transparent" />
        <span className="absolute left-4 top-4 grid h-12 w-12 place-items-center rounded-[14px] bg-cream/95 text-olive shadow-[0_4px_12px_rgb(0_0_0/0.15)] transition-[rotate] duration-300 ease-[var(--ease-expo)] group-hover:-rotate-6">
          <Sym className="h-6 w-auto" />
        </span>
        {counts.length > 0 && (
          <span className="absolute bottom-4 left-4 rounded-lg bg-cream/90 px-2.5 py-1 text-xs font-semibold text-olive">{counts.join(' · ')}</span>
        )}
        <span className="absolute bottom-4 right-4 grid h-11 w-11 place-items-center rounded-[14px] bg-cream text-olive transition-colors duration-200 group-hover:bg-moss group-hover:text-paper">
          <Arrow dir="up-right" className="h-5 w-5" />
        </span>
      </div>
      <p className="eyebrow mt-5 text-ember-ink">{dest.country || ' '}</p>
      <h3 className="display mt-2 text-[1.6rem] leading-[1.1] transition-colors group-hover:text-moss">{dest.name}</h3>
      {dest.intro && <p className="mt-2 line-clamp-2 min-h-[3.1em] text-earth">{dest.intro}</p>}
    </Link>
  )
}

import type { Media } from '@/payload-types'

export const asMedia = (m: unknown): Media | null =>
  typeof m === 'object' && m !== null && 'url' in m ? (m as Media) : null

export function mediaUrl(m: unknown, size: 'thumb' | 'card' | 'hero' | 'original' = 'card') {
  const media = asMedia(m)
  if (!media) return null
  if (size !== 'original') {
    const s = media.sizes?.[size]
    if (s?.url) return s.url
  }
  return media.url ?? null
}

export const money = (amount: number, currency = 'usd') =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency.toUpperCase(),
    maximumFractionDigits: 0,
  }).format(amount)

export const dateRange = (start: string, end: string) => {
  const s = new Date(start)
  const e = new Date(end)
  const sameYear = s.getUTCFullYear() === e.getUTCFullYear()
  const opts: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', timeZone: 'UTC' }
  return `${s.toLocaleDateString('en-US', { ...opts, ...(sameYear ? {} : { year: 'numeric' }) })} – ${e.toLocaleDateString('en-US', { ...opts, year: 'numeric' })}`
}

export const nights = (start: string, end: string) =>
  Math.max(0, Math.round((new Date(end).getTime() - new Date(start).getTime()) / 86_400_000))

export const kindLabel: Record<string, string> = {
  story: 'Story',
  guide: 'Trek guide',
  itinerary: 'Itinerary',
  gear: 'Gear',
}

export const statusLabel: Record<string, string> = {
  open: 'Open',
  'coming-soon': 'Coming soon',
  waitlist: 'Waitlist',
  'sold-out': 'Sold out',
  completed: 'Completed',
}

/** Tag colours: solid and bright, so they stand out on photos and on dark pages alike. */
export const statusTone: Record<string, string> = {
  open: 'bg-[#2e7d32] text-white',
  'coming-soon': 'bg-[#ffc83d] text-[#1c1a18]',
  waitlist: 'bg-[#6247d9] text-white',
  'sold-out': 'bg-[#c2410c] text-white',
  completed: 'bg-[#5f6368] text-white',
}

export const formatDate = (d?: string | null) =>
  d ? new Date(d).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : ''

export const readingMinutes = (text: string) => Math.max(1, Math.round(text.split(/\s+/).length / 220))

type RawDay = {
  id?: string | null
  title: string
  place?: string | null
  distanceKm?: number | null
  hours?: number | null
  gainM?: number | null
  altitudeM?: number | null
  lat?: number | null
  lng?: number | null
  notes?: string | null
  photos?: unknown[] | null
}

/** Shapes itinerary days for the client-side <Itinerary> component. */
export const toItinerary = (days?: RawDay[] | null) =>
  (days ?? []).map((d) => ({
    id: d.id,
    title: d.title,
    place: d.place,
    distanceKm: d.distanceKm,
    hours: d.hours,
    gainM: d.gainM,
    altitudeM: d.altitudeM,
    lat: d.lat,
    lng: d.lng,
    notes: d.notes,
    photos: (d.photos ?? [])
      .map((p) => ({ url: mediaUrl(p, 'card'), alt: asMedia(p)?.alt ?? '' }))
      .filter((p): p is { url: string; alt: string } => Boolean(p.url)),
  }))

/** "1 day", "6 days". */
export const daysLabel = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`

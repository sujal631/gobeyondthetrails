import type { Payload } from 'payload'

/**
 * The "Field log" numbers (Site settings → Your numbers) can be typed by hand or
 * filled in from the site's own content, so they stay true as stories and trips
 * are added:
 *
 *   {next-trip}       date of the next upcoming trip, e.g. "Apr 3"
 *   {next-trip-name}  its title (use it in the label)
 *   {highest}         highest altitude in any published story, e.g. "4,190 m"
 *   {countries}       how many countries the published stories cover
 *   {stories}         how many stories are published
 *
 * A line whose placeholder has nothing to show (no upcoming trip, no altitudes
 * yet) is left out instead of showing something stale or empty.
 */
export const STAT_TOKENS = ['{next-trip}', '{next-trip-name}', '{highest}', '{countries}', '{stories}'] as const

type Stat = { id?: string | null; value: string; label: string }

export async function resolveStats(payload: Payload, stats: Stat[] | null | undefined): Promise<Stat[]> {
  const list = stats ?? []
  if (!list.some((s) => /\{[a-z-]+\}/.test(s.value + s.label))) return list

  const [posts, next] = await Promise.all([
    payload.find({
      collection: 'posts',
      where: { _status: { equals: 'published' } },
      limit: 500,
      depth: 0,
      select: { country: true, days: true },
    }),
    payload.find({
      collection: 'trips',
      where: {
        and: [
          { _status: { equals: 'published' } },
          { status: { not_equals: 'completed' } },
          { startDate: { greater_than_equal: new Date().toISOString() } },
        ],
      },
      sort: 'startDate',
      limit: 1,
      depth: 0,
      select: { title: true, startDate: true },
    }),
  ])

  const highest = Math.max(0, ...posts.docs.flatMap((p) => (p.days ?? []).map((d) => d.altitudeM ?? 0)))
  const countries = new Set(posts.docs.map((p) => p.country?.trim()).filter(Boolean)).size
  const trip = next.docs[0]
  const facts: Record<string, string | null> = {
    '{next-trip}': trip?.startDate
      ? new Date(trip.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
      : null,
    '{next-trip-name}': trip?.title?.trim() || null,
    '{highest}': highest > 0 ? `${highest.toLocaleString('en-US')} m` : null,
    '{countries}': countries > 0 ? String(countries) : null,
    '{stories}': posts.totalDocs > 0 ? String(posts.totalDocs) : null,
  }

  const fill = (text: string) => {
    let missing = false
    const out = text.replace(/\{[a-z-]+\}/g, (t) => {
      const v = facts[t]
      if (v == null) missing = true
      return v ?? ''
    })
    return { out, missing }
  }

  return list.flatMap((s) => {
    const v = fill(s.value)
    const l = fill(s.label)
    return v.missing || l.missing ? [] : [{ ...s, value: v.out, label: l.out }]
  })
}

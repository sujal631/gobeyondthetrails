import type { Destination, Post, Trip } from '@/payload-types'

type WithDays = Pick<Trip | Post, 'days'> & { destination?: unknown }
export type Route = { label: string; points: [number, number][] }

const destId = (d: unknown) => (typeof d === 'object' && d ? (d as { id: number }).id : (d as number | null | undefined))

/** Ordered itinerary coordinates of a trip or story. */
export const routeOf = (doc: WithDays): [number, number][] =>
  (doc.days ?? [])
    .filter((d) => typeof d.lat === 'number' && typeof d.lng === 'number')
    .map((d) => [d.lat as number, d.lng as number])

/** Where a destination sits on the map: its own pin, else the middle of its linked trails. */
export function pinOf(dest: Destination, linked: WithDays[]): [number, number] | null {
  if (typeof dest.lat === 'number' && typeof dest.lng === 'number') return [dest.lat, dest.lng]
  const pts = linked.filter((l) => destId(l.destination) === dest.id).flatMap(routeOf)
  if (!pts.length) return null
  return [pts.reduce((a, p) => a + p[0], 0) / pts.length, pts.reduce((a, p) => a + p[1], 0) / pts.length]
}

export const linkedTo = <T extends { destination?: unknown }>(docs: T[], dest: Destination) =>
  docs.filter((d) => destId(d.destination) === dest.id)

export const highestOf = (docs: WithDays[]) => Math.max(0, ...docs.flatMap((d) => (d.days ?? []).map((x) => x.altitudeM ?? 0)))

/** A trip is bookable/upcoming until it has finished, whatever its status says. */
export const isUpcoming = (t: Pick<Trip, 'status' | 'startDate' | 'endDate'>) =>
  t.status !== 'completed' && (t.endDate ?? t.startDate) >= new Date().toISOString()

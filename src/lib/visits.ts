/** A "day" of visitors begins and ends at midnight here. */
export const VISIT_ZONE = 'America/Chicago'

/** YYYY-MM-DD in that zone. */
export const visitDay = (at = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: VISIT_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(at)

/** Longest absence worth telling apart: the home screen looks back 30 days. */
export const MAX_GAP = 31

export type VisitDay = { fresh: number; all: number; gaps: Record<string, number> }

/**
 * Unique, new and returning visitors over the last `length` of these days (oldest
 * first). A browser is counted on the first of those days it came: that is, when
 * it had never been here, or when its last visit was before the period began.
 */
export function visitorsIn(days: VisitDay[], length: number) {
  let fresh = 0
  let returning = 0
  days.slice(-length).forEach((d, i) => {
    fresh += d.fresh
    for (const [gap, n] of Object.entries(d.gaps)) if (Number(gap) > i) returning += n
  })
  return { unique: fresh + returning, fresh, returning }
}

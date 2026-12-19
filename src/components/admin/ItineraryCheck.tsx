'use client'

import { useFormFields } from '@payloadcms/ui'

const dayCount = (start?: unknown, end?: unknown) => {
  if (typeof start !== 'string' || typeof end !== 'string') return null
  const ms = new Date(end).setUTCHours(0, 0, 0, 0) - new Date(start).setUTCHours(0, 0, 0, 0)
  return Number.isFinite(ms) && ms >= 0 ? Math.round(ms / 86_400_000) + 1 : null
}

/**
 * Sidebar check on a trip: do the dates and the day-by-day itinerary agree?
 * Shown live while editing; it never blocks saving (a trip may group days).
 */
export function ItineraryCheck() {
  const { start, end, rows } = useFormFields(([fields]) => ({
    start: fields.startDate?.value,
    end: fields.endDate?.value,
    rows: fields.days?.value,
  }))
  const dates = dayCount(start, end)
  const days = typeof rows === 'number' ? rows : Array.isArray(rows) ? rows.length : 0

  const n = (k: number) => `${k} ${k === 1 ? 'day' : 'days'}`
  let tone = '#e7f0d8'
  let text: string
  if (dates === null) {
    tone = '#ede9de'
    text = 'Add start and end dates to check the itinerary.'
  } else if (days === 0) {
    tone = '#fce1d1'
    text = `The dates cover ${n(dates)} but there's no itinerary yet. The trip page will say the route is being finalised.`
  } else if (days === dates) {
    text = `✓ Itinerary matches the dates: ${n(dates)}.`
  } else {
    tone = '#fce1d1'
    text = `The dates cover ${n(dates)} but the itinerary has ${days}. Add the missing days, or adjust the dates, so visitors see the whole trip.`
  }

  return (
    <div style={{ background: tone, borderRadius: 12, padding: '12px 14px', fontSize: 14, lineHeight: 1.45, color: '#1c1a18', marginBottom: 16 }}>
      <strong style={{ display: 'block', marginBottom: 4 }}>Itinerary check</strong>
      {text}
    </div>
  )
}

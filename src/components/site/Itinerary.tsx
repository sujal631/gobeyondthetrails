'use client'

import dynamic from 'next/dynamic'
import { useMemo, useRef, useState } from 'react'
import { Clock, MapPin, MoveUpRight, TrendingUp } from 'lucide-react'
import type { MapDay } from './RouteMap'

const RouteMap = dynamic(() => import('./RouteMap'), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-stone" />,
})

export type ItineraryDay = {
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
  photos?: Array<{ url: string; alt: string }>
}

/**
 * Numbered days beside a sticky route map that never moves on its own. The selected
 * day changes only on a click: on a day, or on its pin (which scrolls to the day
 * if it is off-screen). Scrolling never changes it.
 */
export function Itinerary({ days, showNotes = true }: { days: ItineraryDay[]; showNotes?: boolean }) {
  const [active, setActive] = useState(0)
  const refs = useRef<Array<HTMLLIElement | null>>([])

  const mapDays: MapDay[] = useMemo(
    () =>
      days.flatMap((d, i) =>
        typeof d.lat === 'number' && typeof d.lng === 'number' ? [{ lat: d.lat, lng: d.lng, title: d.title, n: i + 1 }] : [],
      ),
    [days],
  )
  const hasMap = mapDays.length >= 2
  const mapIndex = (dayIdx: number) => Math.max(0, mapDays.findIndex((m) => m.n === dayIdx + 1))

  /** Select a day. The page only moves if that day is off-screen (e.g. picked from the map). */
  const select = (i: number, bringIntoView = false) => {
    setActive(i)
    const el = refs.current[i]
    if (!bringIntoView || !el) return
    const r = el.getBoundingClientRect()
    if (r.top >= 152 && r.bottom <= window.innerHeight) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: Math.max(0, r.top + window.scrollY - window.innerHeight * 0.4 + 8), behavior: reduce ? 'auto' : 'smooth' })
  }

  return (
    <div className={`grid items-start gap-10 ${hasMap ? 'lg:grid-cols-[minmax(0,640px)_1fr] lg:gap-12' : ''}`}>
      {hasMap && (
        <div className="order-first h-[300px] overflow-hidden rounded-[20px] border-[1.5px] border-edge lg:order-last lg:sticky lg:top-[152px] lg:h-[calc(100svh-176px)]">
          <RouteMap days={mapDays} active={mapIndex(active)} onSelect={(mi) => select(mapDays[mi].n - 1, true)} />
        </div>
      )}
      <ol className="relative grid content-start gap-4">
        {days.map((d, i) => (
          <li
            key={d.id ?? i}
            ref={(r) => {
              refs.current[i] = r
            }}
            data-idx={i}
            className={`group relative cursor-pointer rounded-[20px] border-[1.5px] bg-card p-5 transition-[border-color,box-shadow,background-color] duration-200 md:p-6 ${
              active === i ? 'border-moss shadow-[0_8px_24px_rgb(64_72_35/0.10)]' : 'border-edge hover:border-rule'
            }`}
            onClick={() => select(i)}
          >
            {/* The whole card is clickable; this button gives keyboards and screen readers a target. */}
            <button
              type="button"
              className="absolute inset-0 z-0 cursor-pointer rounded-[20px] focus-visible:outline-offset-2"
              aria-label={`Day ${i + 1}: ${d.title}${hasMap ? ' — show on the map' : ''}`}
              aria-current={active === i ? 'step' : undefined}
              // Mouse clicks shouldn't make the browser scroll the day into view on focus.
              onMouseDown={(e) => e.preventDefault()}
              onClick={(e) => {
                e.stopPropagation()
                select(i)
              }}
            />
            <div className="pointer-events-none relative flex items-start gap-4">
              <span
                className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-bold transition-colors ${
                  active === i ? 'bg-ember text-white' : 'bg-stone text-olive'
                }`}
                aria-hidden
              >
                {i + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className="eyebrow text-earth">Day {i + 1}</p>
                <h3 className="display mt-1 text-xl leading-snug md:text-2xl">{d.title}</h3>
                <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-earth">
                  {d.distanceKm != null && (
                    <li className="flex items-center gap-1.5">
                      <MoveUpRight className="h-4 w-4 text-moss" aria-hidden />
                      {d.distanceKm} km
                    </li>
                  )}
                  {d.hours != null && (
                    <li className="flex items-center gap-1.5">
                      <Clock className="h-4 w-4 text-moss" aria-hidden />
                      {d.hours} h
                    </li>
                  )}
                  {d.gainM != null && (
                    <li className="flex items-center gap-1.5">
                      <TrendingUp className="h-4 w-4 text-moss" aria-hidden />+{d.gainM.toLocaleString()} m
                    </li>
                  )}
                  {d.altitudeM != null && (
                    <li>
                      High point <strong className="font-semibold text-ink">{d.altitudeM.toLocaleString()} m</strong>
                    </li>
                  )}
                  {d.place && (
                    <li className="flex items-center gap-1.5">
                      <MapPin className="h-4 w-4 text-moss" aria-hidden />
                      {d.place}
                    </li>
                  )}
                </ul>
                {showNotes && d.notes && (
                  // Notes are plain text; blank lines are paragraph breaks.
                  <div className="mt-3 grid gap-3 text-[0.98rem] leading-relaxed text-prose">
                    {d.notes
                      .split(/\n\s*\n/)
                      .map((para) => para.trim())
                      .filter(Boolean)
                      .map((para, k) => (
                        <p key={k} className="whitespace-pre-line">{para}</p>
                      ))}
                  </div>
                )}
                {d.photos && d.photos.length > 0 && (
                  <div className="mt-4 grid grid-cols-3 gap-2">
                    {d.photos.slice(0, 3).map((p) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img key={p.url} src={p.url} alt={p.alt} loading="lazy" className="aspect-[4/3] w-full rounded-xl object-cover" />
                    ))}
                  </div>
                )}
              </div>
            </div>
          </li>
        ))}
      </ol>
    </div>
  )
}

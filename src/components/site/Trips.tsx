import Link from 'next/link'
import type { Trip } from '@/payload-types'
import { dateRange, money, nights, regionLabel, statusLabel } from '@/lib/format'
import { Img } from './Cards'
import { Arrow } from './Brand'
import { ElevationProfile } from './ElevationProfile'
import { WalkingTrail } from './WalkingTrail'
import { Peak, Sun, Tent, Wave } from './Symbols'

const difficulty: Record<string, string> = {
  easy: 'Easy',
  moderate: 'Moderate',
  challenging: 'Challenging',
  strenuous: 'Strenuous',
}

const statusTone: Record<string, string> = {
  open: 'bg-citron text-olive',
  'coming-soon': 'bg-lavender text-violet-ink',
  waitlist: 'bg-peach text-ember-ink',
  'sold-out': 'bg-stone text-earth',
  completed: 'bg-stone text-earth',
}

const howToBook = (t: Trip) => {
  if (t.status === 'sold-out') return 'Sold out — join the waitlist'
  if (t.status === 'coming-soon') return 'Dates coming soon — get notified'
  if (t.bookingMode === 'direct') return `Reserve with a ${t.depositPercent ?? 25}% deposit`
  if (t.bookingMode === 'partner') return `Books through ${t.partner?.name || 'our partner'}`
  return 'Send an enquiry to book'
}

export const highPoint = (t: Pick<Trip, 'days'>) => Math.max(0, ...(t.days ?? []).map((d) => d.altitudeM ?? 0))

/* ------------------------------------------------------------------ */
/* One departure on the board: photo · when, what, how hard · price.    */
/* Fixed column widths, so every row lines up with the one above it.    */

export function DepartureRow({ trip, className = '', style }: { trip: Trip; className?: string; style?: React.CSSProperties }) {
  const few = trip.status === 'open' && typeof trip.spotsLeft === 'number' && trip.spotsLeft > 0 && trip.spotsLeft <= 4
  const days = nights(trip.startDate, trip.endDate) + 1
  const high = highPoint(trip)
  const facts = [
    [trip.country, trip.region && regionLabel[trip.region]].filter(Boolean).join(' · '),
    trip.difficulty && difficulty[trip.difficulty],
    high > 0 && `High point ${high.toLocaleString('en-US')} m`,
    `${trip.groupMin}–${trip.groupMax} travellers`,
  ].filter(Boolean) as string[]

  return (
    <Link
      href={`/trips/${trip.slug}`}
      style={style}
      className={`group grid gap-5 rounded-[24px] border-[1.5px] border-edge bg-card p-3 transition-[translate,box-shadow,border-color] duration-300 ease-[var(--ease-expo)] hover:-translate-y-1 hover:border-sage hover:shadow-[0_16px_40px_rgb(64_72_35/0.14)] md:grid-cols-[240px_minmax(0,1fr)] md:p-4 xl:grid-cols-[260px_minmax(0,1fr)_220px] ${className}`}
    >
      <div className="relative aspect-[16/10] overflow-hidden rounded-[18px] bg-stone md:aspect-auto md:min-h-[200px]">
        <Img media={trip.heroImage} sizes="(min-width: 768px) 260px, 100vw" className="transition-transform duration-700 ease-[var(--ease-expo)] group-hover:scale-[1.05]" />
        <span className={`eyebrow absolute left-3 top-3 rounded-lg px-2.5 py-1.5 text-[0.68rem] ${statusTone[trip.status]}`}>
          {few ? `${trip.spotsLeft} ${trip.spotsLeft === 1 ? 'spot' : 'spots'} left` : statusLabel[trip.status]}
        </span>
      </div>

      <div className="flex min-w-0 flex-col px-2 md:px-0 md:py-2">
        <p className="eyebrow text-ember-ink">
          {dateRange(trip.startDate, trip.endDate)} · {days} days
        </p>
        <h3 className="display mt-2 text-[1.7rem] leading-[1.1] transition-colors group-hover:text-moss md:text-3xl">{trip.title}</h3>
        <p className="mt-2 line-clamp-2 max-w-2xl text-earth">{trip.summary}</p>
        <ul className="mt-4 flex flex-wrap gap-2 text-sm">
          {facts.map((f) => (
            <li key={f} className="rounded-[10px] bg-stone px-2.5 py-1 text-olive">
              {f}
            </li>
          ))}
        </ul>
        {(trip.days?.length ?? 0) > 1 && (
          <ElevationProfile days={trip.days ?? []} variant="mini" className="mt-auto hidden h-10 w-full max-w-md pt-3 md:block" />
        )}
      </div>

      <div className="flex items-end justify-between gap-4 border-t border-edge px-2 pb-2 pt-4 md:col-span-2 xl:col-span-1 xl:flex-col xl:items-stretch xl:justify-between xl:border-l xl:border-t-0 xl:py-2 xl:pl-6 xl:pr-2">
        <div>
          <p className="text-sm text-earth">from</p>
          <p className="display text-3xl">{money(trip.price, trip.currency ?? 'usd')}</p>
          <p className="mt-1 text-sm text-earth">{howToBook(trip)}</p>
        </div>
        <span className="btn btn-primary shrink-0 xl:w-full">
          View trip <Arrow className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
        </span>
      </div>
    </Link>
  )
}

/* ------------------------------------------------------------------ */
/* How booking works: numbered steps joined by a footprint trail.       */

export const defaultSteps = [
  { title: 'Pick your trail', body: 'Every departure shows real dates, the high point, group size and how hard it is — open one for the full day-by-day plan.' },
  { title: 'Hold your spot', body: 'Pay a deposit here, book through a trusted partner, or send an enquiry — each trip says which. The balance is due before departure.' },
  { title: 'Get trail-ready', body: 'You get the itinerary, packing list and acclimatisation notes well before you fly.' },
  { title: 'Walk it together', body: 'A small group, local guides and porters paid fairly — and me there on every step of the trail.' },
]
const stepIcons = [Peak, Sun, Tent, Wave]

export function BookingSteps({ steps }: { steps: { title: React.ReactNode; body: React.ReactNode }[] }) {
  return (
    <div className="steps reveal relative">
      {/* When the steps come into view, the hiker walks from the first to the last, leaving prints. */}
      {/* Stops just before the last step's tile: its centre is ~92.6% along this trail; half a tile (38px) + the hiker (44px). */}
      <WalkingTrail width={1200} stopAt={0.926} stopBeforePx={84} className="pointer-events-none absolute left-[6%] top-[38px] hidden w-[88%] text-moss/70 lg:block" />
      <ol className="relative grid gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
        {steps.map((st, i) => {
          const Icon = stepIcons[i % stepIcons.length]
          return (
            <li key={i} className="relative">
              <div className="flex items-center gap-4 lg:block">
                <span className="relative z-10 grid h-[76px] w-[76px] shrink-0 place-items-center rounded-[22px] bg-paper text-moss shadow-[0_10px_24px_rgb(64_72_35/0.12)] lg:mx-auto">
                  <Icon className="h-9 w-auto" />
                  <span className="absolute -right-2 -top-2 grid h-7 w-7 place-items-center rounded-full bg-ember-ink text-xs font-bold text-white">
                    {i + 1}
                  </span>
                </span>
                <h3 className="display text-2xl leading-tight text-olive lg:mt-6 lg:text-center">{st.title}</h3>
              </div>
              <p className="mt-3 text-olive/90 lg:text-center">{st.body}</p>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

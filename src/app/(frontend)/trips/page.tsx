import { Arranged } from '@/components/site/Arranged'
import type { Metadata } from 'next'
import Link from 'next/link'
import type { Where } from 'payload'
import type { Trip } from '@/payload-types'
import { getCopy, getPayloadClient, getSettings } from '@/lib/payload'
import { dateRange, money, statusLabel, statusTone } from '@/lib/format'
import { regionName, regionsIn } from '@/lib/regions'
import { SectionHead, TripCard } from '@/components/site/Cards'
import { FilterBar, PageHero, RidgeBand, Spotlight, type Filter } from '@/components/site/Page'
import { BookingSteps, DepartureRow, defaultSteps, highPoint } from '@/components/site/Trips'
import { Rail } from '@/components/site/Rail'
import { Arrow } from '@/components/site/Brand'
import { NewsletterNudge } from '@/components/site/Forms'
import { Peak } from '@/components/site/Symbols'
import { Ed } from '@/components/site/Editable'

export const metadata: Metadata = {
  title: 'Group trips',
  description: 'Small-group treks in Nepal, Peru, Guatemala and Patagonia — hosted in person, every step.',
}

type SP = Promise<Record<string, string | string[] | undefined>>
const SHOWN = ['open', 'waitlist', 'sold-out', 'coming-soon']

export default async function TripsPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams
  const region = typeof sp.region === 'string' && sp.region.length <= 40 ? sp.region || undefined : undefined
  const status = sp.status === 'open' || sp.status === 'coming-soon' ? sp.status : undefined

  const payload = await getPayloadClient()
  const c = (await getCopy()).trips
  const [res, settings] = await Promise.all([
    payload.find({
      collection: 'trips',
      where: { _status: { equals: 'published' } } as Where,
      sort: 'startDate',
      pagination: false,
      depth: 1,
    }),
    getSettings(),
  ])

  const now = new Date().toISOString()
  const ends = (t: Trip) => t.endDate ?? t.startDate
  // A trip is upcoming until it has finished, whatever its status says.
  const upcomingAll = res.docs.filter((t) => SHOWN.includes(t.status) && ends(t) >= now)
  const past = res.docs.filter((t) => t.status === 'completed' || ends(t) < now).reverse()
  const upcoming = upcomingAll.filter((t) => (!region || t.region === region) && (!status || t.status === status))
  const next = upcomingAll.find((t) => t.status === 'open') ?? upcomingAll[0]

  // Departures board, grouped by year.
  const byYear = new Map<string, Trip[]>()
  for (const t of upcoming) {
    const y = String(new Date(t.startDate).getUTCFullYear())
    byYear.set(y, [...(byYear.get(y) ?? []), t])
  }

  const count = (r?: string, s?: string) => upcomingAll.filter((t) => (!r || t.region === r) && (!s || t.status === s)).length
  const href = (next: Record<string, string | undefined>) => {
    const q = new URLSearchParams()
    Object.entries({ region, status, ...next }).forEach(([k, v]) => v && q.set(k, v))
    const s = q.toString()
    // Land on the board, wherever on the page the filter was picked.
    return `/trips${s ? `?${s}` : ''}#departures`
  }
  const statuses: Filter[] = [
    { label: 'All departures', href: href({ status: undefined }), active: !status, count: count(region) },
    { label: 'Open to book', href: href({ status: 'open' }), active: status === 'open', count: count(region, 'open') },
    { label: 'Coming soon', href: href({ status: 'coming-soon' }), active: status === 'coming-soon', count: count(region, 'coming-soon') },
  ]
  const regions: Filter[] = [
    { label: 'All regions', href: href({ region: undefined }), active: !region },
    ...regionsIn([...upcomingAll.map((t) => t.region), region])
      .filter((r) => r === region || count(r, status) > 0)
      .map((r) => ({ label: regionName(r), href: href({ region: r }), active: region === r, count: count(r, status) })),
  ]

  const openCount = upcomingAll.filter((t) => t.status === 'open').length
  const countries = new Set(upcomingAll.map((t) => t.country).filter(Boolean)).size
  const highest = Math.max(0, ...upcomingAll.map(highPoint))
  const steps = settings.tripSteps?.length ? settings.tripSteps : defaultSteps

  return (
    <Arranged layout={settings.layout} page="trips">
      <PageHero
        media={settings.tripsHero ?? next?.heroImage}
        photoId="settings.tripsHero"
        photoFallback={next && `doc.trips.${next.id}.heroImage`}
        eyebrow={<Ed id="copy.trips.heroEyebrow">{c.heroEyebrow}</Ed>}
        title={<Ed id="copy.trips.heroTitle">{c.heroTitle}</Ed>}
        sub={<Ed id="copy.trips.heroSub">{c.heroSub}</Ed>}
        note={<Ed id="copy.trips.heroNote">{c.heroNote}</Ed>}
        actions={
          <>
            <Link href="#departures" className="btn btn-light">
              See departures
            </Link>
            <Link href="/work-with-me#contact" className="btn border-[1.5px] border-cream/40 text-cream hover:bg-cream/10">
              Plan a private trek
            </Link>
          </>
        }
        stats={[
          { value: String(openCount), label: openCount === 1 ? 'departure open' : 'departures open' },
          { value: String(countries), label: countries === 1 ? 'country' : 'countries' },
          ...(highest > 0 ? [{ value: `${highest.toLocaleString('en-US')} m`, label: 'highest pass' }] : []),
        ]}
        aside={
          next && (
            <Spotlight
              href={`/trips/${next.slug}`}
              tag="Next departure"
              media={next.heroImage}
              title={next.title}
              meta={`${dateRange(next.startDate, next.endDate)} · from ${money(next.price, next.currency ?? 'usd')}`}
              badge={
                <span className={`eyebrow rounded-lg px-2 py-1 text-[0.62rem] ${statusTone[next.status]}`}>
                  {typeof next.spotsLeft === 'number' && next.status === 'open' && next.spotsLeft <= 4
                    ? `${next.spotsLeft} spots left`
                    : statusLabel[next.status]}
                </span>
              }
              cta="See this trip"
            />
          )
        }
      />

      <FilterBar
        groups={[
          { label: 'Filter by availability', items: statuses },
          { label: 'Filter by region', items: regions, menu: 'Region' },
        ]}
        summary={`${upcoming.length} ${upcoming.length === 1 ? 'departure' : 'departures'}`}
      />

      <section id="departures" data-space="trips.board" data-section="Departures" className="mx-auto max-w-[1440px] anchor-target px-5 pb-20 pt-[50px] md:px-12 md:pb-24 lg:px-[120px]">
        <SectionHead eyebrow={<Ed id="copy.trips.boardEyebrow">{c.boardEyebrow}</Ed>} title={<Ed id="copy.trips.boardTitle">{c.boardTitle}</Ed>} note={<Ed id="copy.trips.boardNote">{c.boardNote}</Ed>} />
        {upcoming.length === 0 ? (
          <div className="reveal mx-auto mt-12 grid max-w-lg justify-items-center rounded-[24px] bg-stone px-8 py-14 text-center">
            <Peak className="h-14 w-auto text-moss" />
            <p className="display mt-6 text-3xl">No departures match</p>
            <p className="mt-2 text-earth">Try another region — or join the list below and hear first when new dates open.</p>
            <Link href="/trips" className="btn btn-primary mt-7">
              Show all departures
            </Link>
          </div>
        ) : (
          <div className="mt-12 grid gap-14">
            {[...byYear.entries()].map(([year, trips]) => (
              <div key={year} className="grid gap-6 lg:grid-cols-[150px_minmax(0,1fr)] lg:gap-10">
                <h3 className="lg:sticky lg:top-36 lg:self-start">
                  <span className="display block text-[3.4rem] leading-none text-moss lg:text-[4.2rem]">{year}</span>
                  <span className="mt-1 block text-sm text-earth">
                    {trips.length} {trips.length === 1 ? 'departure' : 'departures'}
                  </span>
                </h3>
                <div className="grid gap-5">
                  {trips.map((t) => (
                    <DepartureRow key={t.id} trip={t} className="reveal" />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <RidgeBand data-space="trips.steps" data-section="How booking works" className="pb-20 pt-12 md:pb-28 md:pt-14">
        <div className="relative mx-auto max-w-[1440px] px-5 md:px-12 lg:px-[120px]">
          <div className="reveal mx-auto max-w-2xl text-center">
            <p className="hand -rotate-2 text-4xl text-violet-ink"><Ed id="copy.trips.stepsNote">{c.stepsNote}</Ed></p>
            <h2 className="display mt-3 text-[2.2rem] leading-[1.08] text-olive md:text-5xl"><Ed id="copy.trips.stepsTitle">{c.stepsTitle}</Ed></h2>
          </div>
          <div className="mt-14">
            <BookingSteps steps={steps} />
          </div>
        </div>
      </RidgeBand>

      <section data-space="trips.dates" data-section="Dates and private treks" className="mx-auto max-w-[1440px] px-5 py-20 md:px-12 md:py-24 lg:px-[120px]">
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="reveal rounded-[24px] bg-stone p-8 md:p-10">
            <h2 className="display text-3xl md:text-4xl"><Ed id="copy.trips.datesTitle">{c.datesTitle}</Ed></h2>
            <p className="mt-3 max-w-md text-earth"><Ed id="copy.trips.datesBody">{c.datesBody}</Ed></p>
            {/* One sign-up form on the site (footer); this glides there. */}
            <NewsletterNudge label={<Ed id="copy.trips.datesButton">{c.datesButton}</Ed>} source="trips" className="btn btn-primary mt-7" />
          </div>
          <Link
            href="/work-with-me#contact"
            className="reveal group relative isolate flex min-h-[260px] flex-col justify-between overflow-hidden rounded-[24px] bg-forest p-8 text-cream md:p-10"
            style={{ '--i': 1 } as React.CSSProperties}
          >
            <Peak className="absolute -bottom-6 -right-6 -z-10 h-48 w-auto text-cream/10 transition-transform duration-700 ease-[var(--ease-expo)] group-hover:-translate-y-2" />
            <div>
              <p className="eyebrow text-sand"><Ed id="copy.trips.privateEyebrow">{c.privateEyebrow}</Ed></p>
              <h2 className="display mt-3 text-3xl md:text-4xl"><Ed id="copy.trips.privateTitle">{c.privateTitle}</Ed></h2>
              <p className="mt-3 max-w-md text-cream/85"><Ed id="copy.trips.privateBody">{c.privateBody}</Ed></p>
            </div>
            <p className="mt-8 inline-flex items-center gap-2 font-bold text-sand">
              Plan a private trek <Arrow className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
            </p>
          </Link>
        </div>
      </section>

      {past.length > 0 && (
        <section data-space="trips.past" data-section="Past trips" className="pb-20 md:pb-24">
          <div className="mx-auto max-w-[1440px] px-5 md:px-12 lg:px-[120px]">
            <SectionHead eyebrow="Been there" title="Past trips" />
          </div>
          <div className="mt-8">
            <Rail label="Past trips">
              {past.map((t) => (
                <div key={t.id} className="grid h-full w-[300px] sm:w-[340px]">
                  <TripCard trip={t} />
                </div>
              ))}
            </Rail>
          </div>
        </section>
      )}
    </Arranged>
  )
}

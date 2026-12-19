import { Arranged } from '@/components/site/Arranged'
import type { Metadata } from 'next'
import Link from 'next/link'
import type { Destination, Post, Trip } from '@/payload-types'
import { getCopy, getPayloadClient, getSettings } from '@/lib/payload'
import { regionName, regionsIn } from '@/lib/regions'
import { isUpcoming, linkedTo, pinOf, routeOf } from '@/lib/places'
import { DestinationCard, SectionHead } from '@/components/site/Cards'
import { FilterBar, PageHero, RidgeBand, Spotlight, type Filter } from '@/components/site/Page'
import { PlacesMap } from '@/components/site/PlacesMap'
import { Peak, symbolFor, type SymbolName } from '@/components/site/Symbols'
import { Ed } from '@/components/site/Editable'

export const metadata: Metadata = {
  title: 'Destinations',
  description: 'Where I trek: Nepal, Peru, Guatemala, Patagonia and beyond — every place on one map.',
}
type SP = Promise<Record<string, string | string[] | undefined>>

const regionSymbol: Record<string, SymbolName> = {
  himalaya: 'peak',
  andes: 'tent',
  'central-america': 'volcano',
  patagonia: 'wave',
  elsewhere: 'leaf',
}

export default async function DestinationsPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams
  const payload = await getPayloadClient()
  const c = (await getCopy()).destinations
  const settings = await getSettings()
  const published = { _status: { equals: 'published' as const } }
  const [dests, tripsRes, postsRes] = await Promise.all([
    payload.find({ collection: 'destinations', where: { hidden: { not_equals: true } }, pagination: false, sort: 'name', depth: 1 }),
    payload.find({ collection: 'trips', where: published, pagination: false, depth: 0, select: { title: true, slug: true, status: true, startDate: true, endDate: true, destination: true, days: { lat: true, lng: true, altitudeM: true } } }),
    payload.find({ collection: 'posts', where: published, pagination: false, depth: 0, select: { destination: true, days: { lat: true, lng: true } } }),
  ])
  const everything = dests.docs as Destination[]
  const region = typeof sp.region === 'string' && everything.some((d) => d.region === sp.region) ? sp.region : undefined
  const countryList = [...new Set(everything.map((d) => d.country).filter((c): c is string => Boolean(c)))].sort()
  const country = typeof sp.country === 'string' && countryList.includes(sp.country) ? sp.country : undefined
  // Filtered set drives the map and the region board; the hero always shows the whole collection.
  const all = everything.filter((d) => (!region || d.region === region) && (!country || d.country === country))
  const trips = (tripsRes.docs as Trip[]).filter(isUpcoming)
  const posts = postsRes.docs as Post[]

  const stats = new Map(everything.map((d) => [d.id, { trips: linkedTo(trips, d).length, stories: linkedTo(posts, d).length }]))
  const inUse = regionsIn(everything.map((d) => d.region))
  const byRegion = regionsIn(all.map((d) => d.region))
    .map((r) => [r, all.filter((d) => d.region === r)] as const)
    .filter(([, list]) => list.length)
  const featured = [...everything].sort((a, b) => {
    const sa = stats.get(a.id)!, sb = stats.get(b.id)!
    return sb.trips * 2 + sb.stories - (sa.trips * 2 + sa.stories)
  })[0]
  const countries = countryList.length
  const regionsUsed = new Set(everything.map((d) => d.region).filter(Boolean)).size
  const filtered = Boolean(region || country)
  const shownIds = new Set(all.map((d) => d.id))

  const places = all.flatMap((d) => {
    const pin = pinOf(d, [...trips, ...posts])
    return pin ? [{ name: d.name, sub: d.country ?? undefined, lat: pin[0], lng: pin[1], href: `/destinations/${d.slug}` }] : []
  })
  const routes = trips
    .filter((t) => !filtered || shownIds.has(typeof t.destination === 'object' && t.destination ? t.destination.id : (t.destination as number)))
    .map((t) => ({ label: t.title, points: routeOf(t) }))
    .filter((r) => r.points.length > 1)

  const href = (next: Record<string, string | undefined>) => {
    const q = new URLSearchParams()
    Object.entries({ region, country, ...next }).forEach(([k, v]) => v && q.set(k, v))
    const qs = q.toString()
    return `/destinations${qs ? `?${qs}` : ''}#places`
  }
  const count = (r?: string, c?: string) => everything.filter((d) => (!r || d.region === r) && (!c || d.country === c)).length
  const regionFilters: Filter[] = [
    { label: 'All regions', href: href({ region: undefined }), active: !region, count: count(undefined, country) },
    ...inUse
      .filter((r) => r === region || count(r, country) > 0)
      .map((r) => ({ label: regionName(r), href: href({ region: r }), active: region === r, count: count(r, country) })),
  ]
  const countryFilters: Filter[] = [
    { label: 'All countries', href: href({ country: undefined }), active: !country },
    ...countryList
      .filter((c) => c === country || count(region, c) > 0)
      .map((c) => ({ label: c, href: href({ country: c }), active: country === c, count: count(region, c) })),
  ]

  return (
    <Arranged layout={settings.layout} page="places">
      <PageHero
        media={settings.destinationsHero ?? featured?.heroImage}
        photoId="settings.destinationsHero"
        photoFallback={featured && `doc.destinations.${featured.id}.heroImage`}
        eyebrow={<Ed id="copy.destinations.heroEyebrow">{c.heroEyebrow}</Ed>}
        title={<Ed id="copy.destinations.heroTitle">{c.heroTitle}</Ed>}
        sub={<Ed id="copy.destinations.heroSub">{c.heroSub}</Ed>}
        note={<Ed id="copy.destinations.heroNote">{c.heroNote}</Ed>}
        stats={[
          { value: String(everything.length), label: everything.length === 1 ? 'destination' : 'destinations' },
          { value: String(countries), label: countries === 1 ? 'country' : 'countries' },
          { value: String(regionsUsed), label: regionsUsed === 1 ? 'region' : 'regions' },
        ]}
        aside={
          featured && (
            <Spotlight
              href={`/destinations/${featured.slug}`}
              tag="Most explored"
              media={featured.heroImage}
              title={featured.name}
              meta={[
                [featured.country, featured.region && regionName(featured.region)].filter(Boolean).join(' · '),
                `${stats.get(featured.id)!.trips} ${stats.get(featured.id)!.trips === 1 ? 'trip' : 'trips'} · ${stats.get(featured.id)!.stories} ${stats.get(featured.id)!.stories === 1 ? 'story' : 'stories'}`,
              ].join(' — ')}
              cta={`Explore ${featured.name}`}
            />
          )
        }
      />

      <FilterBar
        groups={[
          { label: 'Filter by region', items: regionFilters },
          { label: 'Filter by country', items: countryFilters, menu: 'Country' },
        ]}
        summary={`${all.length} of ${everything.length} ${everything.length === 1 ? 'destination' : 'destinations'}`}
      />

      {/* Results anchor: filters glide here. */}
      <div id="places" className="anchor-target" aria-hidden />
      {all.length === 0 && (
        <div className="mx-auto mt-[50px] grid max-w-lg justify-items-center rounded-[24px] bg-stone px-8 py-14 text-center">
          {filtered ? (
            <>
              <p className="display text-3xl">No places match</p>
              <p className="mt-2 text-earth">Try another region or country.</p>
              <Link href="/destinations#places" className="btn btn-primary mt-7">
                Show every destination
              </Link>
            </>
          ) : (
            <>
              <p className="display text-3xl">New places are on the way</p>
              <p className="mt-2 text-earth">The map fills in as trips and stories go live. Meanwhile, see where the next group heads.</p>
              <Link href="/trips" className="btn btn-primary mt-7">
                See upcoming trips
              </Link>
            </>
          )}
        </div>
      )}
      {places.length > 0 && (
        <section data-space="places.map" data-section="Map" className="mx-auto max-w-[1440px] px-5 pt-[50px] md:px-12 lg:px-[120px]">
          <SectionHead eyebrow={<Ed id="copy.destinations.mapEyebrow">{c.mapEyebrow}</Ed>} title={<Ed id="copy.destinations.mapTitle">{c.mapTitle}</Ed>} note={<Ed id="copy.destinations.mapNote">{c.mapNote}</Ed>}>
            <p className="max-w-sm text-earth"><Ed id="copy.destinations.mapCaption">{c.mapCaption}</Ed></p>
          </SectionHead>
          <PlacesMap places={places} routes={routes} label="Map of every destination and trip route" className="reveal mt-10" height={540} />
        </section>
      )}

      <section data-space="places.list" data-section="All places" className="mx-auto grid max-w-[1440px] gap-16 px-5 pb-20 pt-16 md:px-12 md:pb-24 md:pt-24 lg:px-[120px]">
        {byRegion.map(([r, list]) => {
          const Sym = symbolFor[regionSymbol[r] ?? (list[0].symbol as SymbolName) ?? 'peak'] ?? Peak
          return (
            <div key={r} id={r} className="grid anchor-target gap-8 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-10">
              <div className="lg:sticky lg:top-36 lg:self-start">
                <Sym className="h-10 w-auto text-moss" />
                <h2 className="display mt-4 text-[2.4rem] leading-none text-moss">{regionName(r)}</h2>
                <p className="mt-2 text-sm text-earth">
                  {list.length} {list.length === 1 ? 'destination' : 'destinations'}
                </p>
              </div>
              <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 xl:grid-cols-3">
                {list.map((d, i) => (
                  <DestinationCard
                    key={d.id}
                    dest={d}
                    trips={stats.get(d.id)!.trips}
                    stories={stats.get(d.id)!.stories}
                    className="reveal"
                    style={{ '--i': i % 3 } as React.CSSProperties}
                  />
                ))}
              </div>
            </div>
          )
        })}
      </section>

      <RidgeBand data-space="places.band" data-section="Plan a trail" className="pb-20 pt-12 md:pb-24 md:pt-14">
        <div className="reveal relative mx-auto max-w-3xl px-5 text-center md:px-12">
          <p className="hand -rotate-2 text-4xl text-violet-ink"><Ed id="copy.destinations.bandNote">{c.bandNote}</Ed></p>
          <h2 className="display mt-4 text-[2.2rem] leading-[1.08] text-olive md:text-5xl"><Ed id="copy.destinations.bandTitle">{c.bandTitle}</Ed></h2>
          <p className="mx-auto mt-4 max-w-xl text-olive/90"><Ed id="copy.destinations.bandBody">{c.bandBody}</Ed></p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/work-with-me#contact" className="btn btn-primary">
              Plan a private trek
            </Link>
            <Link href="/trips" className="btn btn-light">
              See group trips
            </Link>
          </div>
        </div>
      </RidgeBand>
    </Arranged>
  )
}

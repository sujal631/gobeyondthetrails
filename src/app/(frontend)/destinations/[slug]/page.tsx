import { Arranged } from '@/components/site/Arranged'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { showPrayerFlags } from '@/fields/prayerFlags'
import type { Destination, Post, Trip } from '@/payload-types'
import { getCopy, getPayloadClient, getSettings } from '@/lib/payload'
import { dateRange, money, statusLabel, statusTone } from '@/lib/format'
import { fromRegion, regionName } from '@/lib/regions'
import { highestOf, isUpcoming, pinOf, routeOf } from '@/lib/places'
import { DestinationTile, FeatureStoryCard, JournalCard, SectionHead } from '@/components/site/Cards'
import { PageHero, RidgeBand, Spotlight } from '@/components/site/Page'
import { DepartureRow } from '@/components/site/Trips'
import { PlacesMap } from '@/components/site/PlacesMap'
import { Rail } from '@/components/site/Rail'
import { NewsletterNudge } from '@/components/site/Forms'
import { Tent } from '@/components/site/Symbols'
import { Ed } from '@/components/site/Editable'
import { Prose, headingsOf } from '@/components/site/Prose'

/** A guide with at least one paragraph or list (an empty editor saves an empty root). */
const guideHas = (g: unknown) => Boolean((g as { root?: { children?: unknown[] } } | null)?.root?.children?.some((c) => /"text":"[^"]/.test(JSON.stringify(c))))

type Props = { params: Promise<{ slug: string }> }

async function getDest(slug: string) {
  const payload = await getPayloadClient()
  const res = await payload.find({ collection: 'destinations', where: { and: [{ slug: { equals: slug } }, { hidden: { not_equals: true } }] }, limit: 1, depth: 1 })
  return res.docs[0] as Destination | undefined
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const d = await getDest((await params).slug)
  return d ? { title: d.name, description: d.intro ?? undefined } : {}
}

export default async function DestinationPage({ params }: Props) {
  const dest = await getDest((await params).slug)
  const s = await getSettings()
  if (!dest) notFound()
  const copy = await getCopy()
  const payload = await getPayloadClient()
  const published = { _status: { equals: 'published' as const } }
  const [postsRes, tripsRes, others] = await Promise.all([
    payload.find({ collection: 'posts', where: { and: [{ destination: { equals: dest.id } }, published] }, sort: '-publishedAt', pagination: false, depth: 1 }),
    payload.find({ collection: 'trips', where: { and: [{ destination: { equals: dest.id } }, published] }, sort: 'startDate', pagination: false, depth: 1 }),
    payload.find({ collection: 'destinations', where: { and: [{ id: { not_equals: dest.id } }, { hidden: { not_equals: true } }] }, sort: 'name', limit: 12, depth: 0 }),
  ])
  const posts = postsRes.docs as Post[]
  const trips = (tripsRes.docs as Trip[]).filter(isUpcoming)
  const next = trips.find((t) => t.status === 'open') ?? trips[0]
  const highest = highestOf([...trips, ...posts])

  const pin = pinOf(dest, [...trips, ...posts])
  const routes = [...trips, ...posts].map((d) => ({ label: d.title, points: routeOf(d) })).filter((r) => r.points.length > 1)
  const [feature, ...restPosts] = posts

  return (
    <Arranged layout={s.layout} page="place">
      <PageHero
        media={dest.heroImage}
        photoId={`doc.destinations.${dest.id}.heroImage`}
        flags={showPrayerFlags(dest)}
        eyebrow={[dest.country, dest.region && regionName(dest.region)].filter(Boolean).join(' · ') || 'Destination'}
        title={<span data-edit={`doc.destinations.${dest.id}.name`}>{dest.name}</span>}
        sub={dest.intro ? <span data-edit={`doc.destinations.${dest.id}.intro`}>{dest.intro}</span> : undefined}
        actions={
          (trips.length > 0 || posts.length > 0) && (
            <>
              {trips.length > 0 && (
                <Link href="#trips" className="btn btn-light">
                  See trips here
                </Link>
              )}
              {posts.length > 0 && (
                <Link href="#stories" className="btn border-[1.5px] border-cream/40 text-cream hover:bg-cream/10">
                  Read the stories
                </Link>
              )}
            </>
          )
        }
        stats={[
          { value: String(trips.length), label: trips.length === 1 ? 'upcoming trip' : 'upcoming trips' },
          { value: String(posts.length), label: posts.length === 1 ? 'story' : 'stories' },
          ...(highest > 0 ? [{ value: `${highest.toLocaleString('en-US')} m`, label: 'highest point' }] : []),
        ]}
        aside={
          next && (
            <Spotlight
              href={`/trips/${next.slug}`}
              tag="Next trip here"
              media={next.heroImage}
              title={next.title}
              meta={`${dateRange(next.startDate, next.endDate)} · from ${money(next.price, next.currency ?? 'usd')}`}
              badge={<span className={`eyebrow rounded-lg px-2 py-1 text-[0.62rem] ${statusTone[next.status]}`}>{statusLabel[next.status]}</span>}
              cta="See this trip"
            />
          )
        }
      />

      {/* The place guide (house format): text on the left, "In this guide" beside it. */}
      {guideHas(dest.guide) && (
        <section data-space="place.guide" data-section="Place guide" className="mx-auto max-w-[1440px] px-5 md:px-12 lg:px-[120px]">
          <div className="grid gap-12 lg:grid-cols-[minmax(0,680px)_260px] lg:justify-between">
            <Prose data={dest.guide} className="prose-journal min-w-0" />
            {headingsOf(dest.guide).length > 1 && (
              <aside aria-label="In this guide" className="hidden lg:block">
                <nav className="sticky top-28 rounded-[20px] border-[1.5px] border-edge bg-card p-6">
                  <p className="eyebrow text-ember-ink">In this guide</p>
                  <ol className="mt-3 grid gap-2 border-l-2 border-edge pl-4 text-[0.95rem]">
                    {headingsOf(dest.guide).map((h) => (
                      <li key={h.id}>
                        <a href={`#${h.id}`} className="text-earth transition-colors hover:text-ink">{h.text}</a>
                      </li>
                    ))}
                  </ol>
                </nav>
              </aside>
            )}
          </div>
        </section>
      )}

      {pin && (
        <section data-space="place.map" data-section="Map" className="mx-auto max-w-[1440px] px-5 md:px-12 lg:px-[120px]">
          <SectionHead eyebrow="On the map" title={routes.length ? `The trails around ${dest.name}` : `Where ${dest.name} is`} />
          <PlacesMap
            className="reveal mt-10"
            height={480}
            label={`Map of ${dest.name}`}
            places={[{ name: dest.name, sub: dest.country ?? undefined, lat: pin[0], lng: pin[1], active: true }]}
            routes={routes}
          />
        </section>
      )}

      <section id="trips" data-space="place.trips" data-section="Trips here" className="mx-auto max-w-[1440px] anchor-target px-5 md:px-12 lg:px-[120px]">
        <SectionHead eyebrow="Trek it together" title={`Trips in ${dest.name}`} />
        {trips.length ? (
          <div className="mt-10 grid gap-5">
            {trips.map((t) => (
              <DepartureRow key={t.id} trip={t} className="reveal" />
            ))}
          </div>
        ) : (
          <div className="reveal mt-10 grid gap-6 rounded-[24px] bg-stone p-6 md:grid-cols-[auto_1fr_auto] md:items-center md:p-10">
            <Tent className="h-14 w-auto text-moss" />
            <div>
              <p className="display text-2xl">No trips here yet</p>
              <p className="mt-1 text-earth">Join the list and you’ll hear first when dates open.</p>
            </div>
            <NewsletterNudge label={<Ed id="copy.destinations.emptyButton">{copy.destinations.emptyButton}</Ed>} source="destination" />
          </div>
        )}
      </section>

      <section id="stories" data-space="place.stories" data-section="Stories here" className="mx-auto max-w-[1440px] anchor-target px-5 md:px-12 lg:px-[120px]">
        <SectionHead eyebrow="The journal" title={`Stories from ${dest.name}`}>
          <Link href={`/journal${dest.region ? `?region=${encodeURIComponent(dest.region)}` : ''}`} className="btn btn-ghost self-start md:self-auto">
            More from {dest.region ? fromRegion(dest.region) : 'the journal'}
          </Link>
        </SectionHead>
        {feature ? (
          <div className="mt-10 grid gap-x-6 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
            <FeatureStoryCard post={feature} className={`reveal ${restPosts.length ? 'md:col-span-2' : 'md:col-span-2 lg:col-span-3'}`} />
            {restPosts.map((p, i) => (
              <JournalCard key={p.id} post={p} className="reveal" style={{ '--i': (i + 2) % 3 } as React.CSSProperties} />
            ))}
          </div>
        ) : (
          <p className="mt-8 text-earth">Stories from {dest.name} are on their way.</p>
        )}
      </section>

      {others.docs.length > 0 && (
        <RidgeBand data-space="place.more" data-section="Other places">
          <div className="mx-auto max-w-[1440px] px-5 md:px-12 lg:px-[120px]">
            <div className="reveal">
              <p className="hand -rotate-2 text-4xl text-violet-ink">keep walking</p>
              <h2 className="display mt-4 text-[2.1rem] leading-[1.08] text-olive md:text-[2.6rem]">Other places on the trail</h2>
            </div>
          </div>
          <div className="mt-8">
            <Rail label="Other destinations">
              {others.docs.map((d) => (
                <DestinationTile key={d.id} dest={d} />
              ))}
            </Rail>
          </div>
        </RidgeBand>
      )}
    </Arranged>
  )
}

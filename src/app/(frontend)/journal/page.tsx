import { Arranged } from '@/components/site/Arranged'
import { arrangeCards } from '@/lib/layout'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Where } from 'payload'
import type { Post } from '@/payload-types'
import { getCopy, getPayloadClient, getSettings } from '@/lib/payload'
import { formatDate, kindLabel } from '@/lib/format'
import { fromRegion, regionName, regionsIn } from '@/lib/regions'
import { DestinationTile, FeatureStoryCard, JournalCard, SectionHead } from '@/components/site/Cards'
import { FilterBar, PageHero, Spotlight, type Filter } from '@/components/site/Page'
import { Rail } from '@/components/site/Rail'
import { Hiker } from '@/components/site/Brand'
import { Tent } from '@/components/site/Symbols'
import { Arrow } from '@/components/site/Brand'
import { Ed } from '@/components/site/Editable'

export const metadata: Metadata = {
  title: 'Journal',
  description: 'Trek guides, day-by-day itineraries and stories from the Himalayas, the Andes and Central America.',
}

type SP = Promise<Record<string, string | string[] | undefined>>
const PER_PAGE = 12
const kindPlural: Record<string, string> = { story: 'Stories', guide: 'Trek guides', itinerary: 'Itineraries', gear: 'Gear notes' }

export default async function JournalPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams
  const kind = typeof sp.kind === 'string' && sp.kind in kindLabel ? sp.kind : undefined
  const region = typeof sp.region === 'string' && sp.region.length <= 40 ? sp.region || undefined : undefined
  const page = Math.min(500, Math.max(1, Math.floor(Number(sp.page)) || 1))
  const filtered = Boolean(kind || region)

  const payload = await getPayloadClient()
  const c = (await getCopy()).journal
  const settings = await getSettings()
  const published: Where = { _status: { equals: 'published' } }
  const [all, latestRes, res, destinations] = await Promise.all([
    // Light list of every story, for counts and the hero numbers.
    payload.find({
      collection: 'posts',
      where: published,
      pagination: false,
      depth: 0,
      select: { kind: true, region: true, country: true, days: { altitudeM: true } },
    }),
    payload.find({ collection: 'posts', where: published, sort: '-publishedAt', limit: 1, depth: 1 }),
    payload.find({
      collection: 'posts',
      where: {
        and: [published, ...(kind ? [{ kind: { equals: kind } }] : []), ...(region ? [{ region: { equals: region } }] : [])],
      },
      sort: '-publishedAt',
      limit: PER_PAGE,
      page,
      depth: 1,
    }),
    payload.find({ collection: 'destinations', where: { hidden: { not_equals: true } }, limit: 12, depth: 0, sort: 'name' }),
  ])

  // A page number past the end is a dead link, not an empty page.
  if (page > 1 && page > res.totalPages) notFound()

  const latest = latestRes.docs[0] as Post | undefined
  // The newest story is already the hero on the first, unfiltered page.
  const docs = !filtered && page === 1 && latest ? res.docs.filter((d) => d.id !== latest.id) : res.docs
  const [feature, ...rest] = page === 1 ? docs : [undefined, ...docs]

  // Facet counts: types within the chosen region, regions within the chosen type.
  const posts = all.docs as Pick<Post, 'kind' | 'region' | 'country' | 'days'>[]
  const count = (k?: string, r?: string) => posts.filter((p) => (!k || p.kind === k) && (!r || p.region === r)).length
  const countries = new Set(posts.map((p) => p.country).filter(Boolean)).size
  const highest = Math.max(0, ...posts.flatMap((p) => (p.days ?? []).map((d) => d.altitudeM ?? 0)))

  const href = (next: Record<string, string | undefined>) => {
    const q = new URLSearchParams()
    Object.entries({ kind, region, ...next }).forEach(([k, v]) => v && q.set(k, v))
    const s = q.toString()
    // Land on the results, wherever on the page the filter was picked.
    return `/journal${s ? `?${s}` : ''}#stories`
  }
  const kinds: Filter[] = [
    { label: 'Everything', href: href({ kind: undefined, page: undefined }), active: !kind, count: count(undefined, region) },
    ...Object.entries(kindLabel).map(([k, l]) => ({ label: l, href: href({ kind: k, page: undefined }), active: kind === k, count: count(k, region) })),
  ]
  const regions: Filter[] = [
    { label: 'All regions', href: href({ region: undefined, page: undefined }), active: !region },
    ...regionsIn([...posts.map((p) => p.region), region])
      .filter((r) => r === region || count(kind, r) > 0)
      .map((r) => ({ label: regionName(r), href: href({ region: r, page: undefined }), active: region === r, count: count(kind, r) })),
  ]

  const heading = filtered
    ? [kind ? kindPlural[kind] ?? kindLabel[kind] : 'Stories', region ? `from ${fromRegion(region)}` : ''].filter(Boolean).join(' ')
    : <Ed id="copy.journal.gridTitle">{c.gridTitle}</Ed>

  return (
    <Arranged layout={settings.layout} page="journal">
      <PageHero
        media={settings.journalHero ?? latest?.heroImage}
        photoId="settings.journalHero"
        photoFallback={latest && `doc.posts.${latest.id}.heroImage`}
        eyebrow={<Ed id="copy.journal.heroEyebrow">{c.heroEyebrow}</Ed>}
        title={<Ed id="copy.journal.heroTitle">{c.heroTitle}</Ed>}
        sub={<Ed id="copy.journal.heroSub">{c.heroSub}</Ed>}
        note={<Ed id="copy.journal.heroNote">{c.heroNote}</Ed>}
        stats={[
          { value: String(posts.length), label: posts.length === 1 ? 'story' : 'stories' },
          { value: String(countries), label: countries === 1 ? 'country' : 'countries' },
          ...(highest > 0 ? [{ value: `${highest.toLocaleString('en-US')} m`, label: 'highest point written up' }] : []),
        ]}
        aside={
          latest && (
            <Spotlight
              href={`/journal/${latest.slug}`}
              tag="New on the journal"
              media={latest.heroImage}
              title={latest.title}
              meta={[kindLabel[latest.kind], latest.country, formatDate(latest.publishedAt)].filter(Boolean).join(' · ')}
              body={latest.excerpt ? <span className="line-clamp-2">{latest.excerpt}</span> : undefined}
              cta="Read the latest story"
            />
          )
        }
      />

      <FilterBar
        groups={[
          { label: 'Filter by type', items: kinds },
          { label: 'Filter by region', items: regions, menu: 'Region' },
        ]}
        summary={`${res.totalDocs} ${res.totalDocs === 1 ? 'story' : 'stories'}`}
      />

      <section id="stories" data-space="journal.stories" data-section="Stories" className="mx-auto max-w-[1440px] anchor-target px-5 pb-20 pt-[50px] md:px-12 md:pb-24 lg:px-[120px]">
        {res.totalDocs === 0 ? (
          <div className="reveal mx-auto grid max-w-lg justify-items-center rounded-[24px] bg-stone px-8 py-14 text-center">
            <Tent className="h-16 w-auto text-moss" />
            <p className="display mt-6 text-3xl">Nothing on this trail yet</p>
            <p className="mt-2 text-earth">Try another filter, or check back after the next trek.</p>
            <Link href="/journal" className="btn btn-primary mt-7">
              Show every story
            </Link>
          </div>
        ) : (
          <>
            <SectionHead eyebrow={page > 1 ? `Page ${page} of ${res.totalPages}` : filtered ? 'Filtered' : 'The archive'} title={heading} />
            <div className="mt-10 grid gap-x-6 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
              {feature && <FeatureStoryCard post={feature} className="reveal md:col-span-2" />}
              {rest.filter((p): p is Post => Boolean(p)).map((p, i) => (
                <JournalCard
                  key={p.id}
                  post={p}
                  className="reveal"
                  style={{ '--i': feature ? (i + 2) % 3 : i % 3 } as React.CSSProperties}
                />
              ))}
              {/* Fill a gap at the end of the last row with a way to ask for a route. */}
              {(rest.filter(Boolean).length + (feature ? 2 : 0)) % 3 === 2 && (
                <Link
                  href="/work-with-me#contact"
                  className="reveal group hidden flex-col justify-between rounded-[24px] border-[1.5px] border-dashed border-rule p-8 transition-colors hover:border-moss hover:bg-card lg:flex"
                  style={{ '--i': 2 } as React.CSSProperties}
                >
                  <Tent className="h-14 w-auto self-start text-moss" />
                  <div>
                    <p className="hand -rotate-2 text-3xl text-violet-ink"><Ed id="copy.journal.askNote">{c.askNote}</Ed></p>
                    <p className="display mt-3 text-2xl leading-tight"><Ed id="copy.journal.askTitle">{c.askTitle}</Ed></p>
                    <p className="mt-5 inline-flex items-center gap-2 font-bold text-moss">
                      Send a question <Arrow className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </p>
                  </div>
                </Link>
              )}
            </div>

            {(res.hasPrevPage || res.hasNextPage) && (
              <nav className="mt-16 flex items-center justify-between gap-4 border-t border-edge pt-8" aria-label="Pagination">
                {res.hasPrevPage ? (
                  <Link className="btn btn-ghost group gap-3" href={href({ page: page - 1 > 1 ? String(page - 1) : undefined })}>
                    <Hiker dir="left" className="h-7 w-7 text-moss" /> Newer stories
                  </Link>
                ) : (
                  <span />
                )}
                <p className="text-sm text-earth">
                  Page {page} of {res.totalPages}
                </p>
                {res.hasNextPage ? (
                  <Link className="btn btn-ghost group gap-3" href={href({ page: String(page + 1) })}>
                    Older stories <Hiker className="h-7 w-7 text-moss" />
                  </Link>
                ) : (
                  <span />
                )}
              </nav>
            )}
          </>
        )}
      </section>

      {!filtered && page === 1 && destinations.docs.length > 0 && (
        <section data-space="journal.places" data-section="Places" className="pb-20 md:pb-24">
          <div className="mx-auto max-w-[1440px] px-5 md:px-12 lg:px-[120px]">
            <SectionHead eyebrow={<Ed id="copy.journal.placesEyebrow">{c.placesEyebrow}</Ed>} title={<Ed id="copy.journal.placesTitle">{c.placesTitle}</Ed>} />
          </div>
          <div className="mt-8">
            <Rail label="Destinations">
              {arrangeCards(destinations.docs, settings.layout, 'journal.places').map((d) => (
                <DestinationTile key={d.id} dest={d} />
              ))}
            </Rail>
          </div>
        </section>
      )}

    </Arranged>
  )
}

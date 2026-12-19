import { Arranged } from '@/components/site/Arranged'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, permanentRedirect } from 'next/navigation'
import { showPrayerFlags } from '@/fields/prayerFlags'
import { Prose, headingsOf } from '@/components/site/Prose'
import { Difficulty } from '@/components/site/Difficulty'
import { Mountain } from 'lucide-react'
import { Arrow } from '@/components/site/Brand'
import type { Post, Trip } from '@/payload-types'
import { getCopy, getPayloadClient, getSettings } from '@/lib/payload'
import { isPreview } from '@/lib/preview'
import { asMedia, dateRange, formatDate, kindLabel, mediaUrl, money, toItinerary } from '@/lib/format'
import { regionName } from '@/lib/regions'
import { Img, StoryCard } from '@/components/site/Cards'
import { ElevationLegend, ElevationProfile } from '@/components/site/ElevationProfile'
import { PageHero } from '@/components/site/Page'
import { Itinerary } from '@/components/site/Itinerary'
import { Rail } from '@/components/site/Rail'
import { NewsletterNudge } from '@/components/site/Forms'
import { Sun } from '@/components/site/Symbols'
import { Ed } from '@/components/site/Editable'

/**
 * Addresses a story used to have (it may have been shared). Visitors are sent on, but only
 * when the new story exists in this database, so a copy without it shows "not found" instead
 * of redirecting to nowhere.
 */
const RETIRED_SLUGS: Record<string, string> = {
  'crossing-thorong-la-my-annapurna-circuit-notes': 'chasing-stars-beneath-annapurna',
}

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }

async function getPost(slug: string, draft: boolean) {
  const payload = await getPayloadClient()
  const res = await payload.find({
    collection: 'posts',
    where: draft ? { slug: { equals: slug } } : { and: [{ slug: { equals: slug } }, { _status: { equals: 'published' } }] },
    draft,
    overrideAccess: draft,
    limit: 1,
    depth: 2,
  })
  return res.docs[0] as Post | undefined
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const post = await getPost(slug, false)
  if (!post) return {}
  const img = mediaUrl(post.heroImage, 'hero')
  return {
    title: post.metaTitle || post.title,
    description: post.metaDescription || post.excerpt || undefined,
    openGraph: { type: 'article', images: img ? [img] : undefined },
    alternates: { canonical: `/journal/${post.slug}` },
  }
}

export default async function PostPage({ params, searchParams }: Props) {
  const { slug } = await params
  const preview = await isPreview(await searchParams)
  const post = await getPost(slug, preview)
  if (!post) {
    const moved = RETIRED_SLUGS[slug]
    if (moved && (await getPost(moved, false))) permanentRedirect(`/journal/${moved}`)
    notFound()
  }
  const contents = headingsOf(post.content)

  const s = await getSettings()
  const copy = await getCopy()
  const payload = await getPayloadClient()
  const more = await payload.find({
    collection: 'posts',
    where: { and: [{ _status: { equals: 'published' } }, { id: { not_equals: post.id } }] },
    sort: '-publishedAt',
    limit: 6,
    depth: 1,
  })

  const hero = asMedia(post.heroImage)
  const days = post.days ?? []
  const maxAlt = Math.max(0, ...days.map((d) => d.altitudeM ?? 0))
  const totalKm = days.reduce((a, d) => a + (d.distanceKm ?? 0), 0)
  const trip = typeof post.relatedTrip === 'object' ? (post.relatedTrip as Trip | null) : null
  // The same photo can be picked twice in the Studio; show it once.
  const gallery = ((post.gallery ?? []).map(asMedia).filter(Boolean)).filter((g, i, all) => all.findIndex((x) => x?.id === g?.id) === i)

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.excerpt,
    datePublished: post.publishedAt,
    dateModified: post.updatedAt,
    author: { '@type': 'Person', name: s.authorName },
    image: mediaUrl(hero, 'hero') ?? undefined,
  }

  return (
    <article>
      <Arranged layout={s.layout} page="story">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      {preview && (
        <div className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-ink px-4 py-2 text-sm text-cream shadow-lg">
          Preview — showing your latest draft
        </div>
      )}

      {/* Same hero as every other page: photo eases in, words rise in, and it shrinks into a card as you scroll. */}
      <PageHero
        media={hero}
        photoId={`doc.posts.${post.id}.heroImage`}
        flags={showPrayerFlags(post)}
        eyebrow={[kindLabel[post.kind], post.country, post.region && regionName(post.region)].filter(Boolean).join(' · ')}
        title={<span data-edit={`doc.posts.${post.id}.title`}>{post.title}</span>}
        note={post.handNote ? <span data-edit={`doc.posts.${post.id}.handNote`}>{post.handNote}</span> : undefined}
        sub={
          <span className="text-base text-cream/85">
            By {s.authorName}
            {post.publishedAt ? ` · ${formatDate(post.publishedAt)}` : ''}
          </span>
        }
      />

      {/* At-a-glance trek data */}
      {days.length > 0 && (
        <section data-space="story.data" data-section="Trek data" className="edge border-b border-edge bg-stone/60" aria-label="Trek data">
          <div className="mx-auto grid max-w-[1440px] gap-8 px-5 md:px-12 lg:grid-cols-[auto_1fr] lg:items-center lg:gap-16 lg:px-[120px]">
            <dl className="flex flex-wrap gap-6 sm:gap-10">
              {/* Only facts the story actually has: no "Distance —" when no distances were logged. */}
              {(
                [
                  ['Days', String(days.length)],
                  totalKm ? ['Distance', `${Math.round(totalKm)} km`] : null,
                  maxAlt ? ['High point', `${maxAlt.toLocaleString()} m`] : null,
                ].filter(Boolean) as [string, string][]
              ).map(([k, v]) => (
                <div key={k}>
                  <dt className="eyebrow text-earth">{k}</dt>
                  <dd className="display mt-1 text-3xl text-olive">{v}</dd>
                </div>
              ))}
              {post.difficulty && (
                <div>
                  <dt className="eyebrow text-earth">Difficulty</dt>
                  <dd className="display mt-1 flex h-9 items-center text-3xl text-olive">
                    <Difficulty level={post.difficulty} size="lg" />
                  </dd>
                </div>
              )}
            </dl>
            <div>
              <ElevationProfile days={days} className="h-28 w-full md:h-32" />
              <ElevationLegend days={days} />
            </div>
          </div>
        </section>
      )}

      {/* Body */}
      <div data-space="story.body" data-section="Story text" className="mx-auto max-w-[1440px] px-5 md:px-12 lg:px-[120px]">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,680px)_260px] lg:justify-between">
          <div className="min-w-0">
            {post.excerpt && <p className="display text-[1.45rem] leading-[1.4] text-earth"><span data-edit={`doc.posts.${post.id}.excerpt`}>{post.excerpt}</span></p>}
            {post.content && <Prose data={post.content} className="prose-journal mt-10" />}
          </div>
          {/* In this story: the sections, the grade and a jump to the days. Stays in view on desktop. */}
          {(contents.length > 1 || post.difficulty || days.length > 0) && (
            <aside aria-label="In this story" className="hidden lg:block">
              <div className="sticky top-28 grid gap-6 rounded-[20px] border-[1.5px] border-edge bg-card p-6">
                {contents.length > 1 && (
                  <nav aria-label="Sections">
                    <p className="eyebrow text-ember-ink">In this story</p>
                    <ol className="mt-3 grid gap-2 border-l-2 border-edge pl-4 text-[0.95rem]">
                      {contents.map((h) => (
                        <li key={h.id}>
                          <a href={`#${h.id}`} className="text-earth transition-colors hover:text-ink">{h.text}</a>
                        </li>
                      ))}
                      {days.length > 0 && (
                        <li>
                          <a href="#days" className="text-earth transition-colors hover:text-ink">Day by day</a>
                        </li>
                      )}
                    </ol>
                  </nav>
                )}
                {post.difficulty && (
                  <div>
                    <p className="eyebrow text-earth">Difficulty</p>
                    <Difficulty level={post.difficulty} className="mt-2 font-semibold text-ink" />
                  </div>
                )}
              </div>
            </aside>
          )}
        </div>
      </div>

      {/* Day by day with sticky map */}
      {days.length > 0 && (
        <section id="days" data-space="story.days" data-section="Day by day" className="edge anchor-target bg-stone/60" aria-labelledby="days-title">
          <div className="mx-auto max-w-[1440px] px-5 md:px-12 lg:px-[120px]">
            <p className="eyebrow text-ember-ink">Day by day</p>
            <h2 id="days-title" className="display mt-3 text-[2.2rem] md:text-[2.6rem]">
              The route
            </h2>
            <div className="mt-10">
              <Itinerary days={toItinerary(days)} />
            </div>
          </div>
        </section>
      )}

      {/* Gallery */}
      {gallery.length > 1 && (
        <section data-space="story.gallery" data-section="Gallery" className="mx-auto max-w-[1440px] px-5 md:px-12 lg:px-[120px]" aria-label="Photo gallery">
          <div className="columns-1 gap-4 sm:columns-2 lg:columns-3">
            {gallery.map((m, i) => (
              <figure key={`${m!.id}-${i}`} className="mb-4 break-inside-avoid">
                <Img media={m} fill={false} className="w-full rounded-[20px]" sizes="(min-width: 1024px) 33vw, 100vw" />
                {(m!.caption || m!.location) && (
                  <figcaption className="mt-2 px-1 text-sm text-earth">{[m!.caption, m!.location].filter(Boolean).join(' · ')}</figcaption>
                )}
              </figure>
            ))}
          </div>
        </section>
      )}

      {/* End of the story: the trip it leads to (if any) beside the sign-up nudge. */}
      <section data-space="story.signup" data-section="Trip and sign-up" className="mx-auto max-w-[1440px] px-5 md:px-12 lg:px-[120px]">
        <div className={`grid gap-5 ${trip?.slug ? 'lg:grid-cols-2' : ''}`}>
          {trip && trip.slug && (
            <Link
              href={`/trips/${trip.slug}`}
              className="reveal group grid grid-cols-[112px_minmax(0,1fr)] overflow-hidden rounded-[24px] bg-lavender text-[#1c1a18] sm:grid-cols-[180px_minmax(0,1fr)]"
            >
              <div className="relative">
                <Img media={trip.heroImage} sizes="180px" />
              </div>
              <div className="p-5 md:p-8">
                <p className="hand -rotate-2 text-2xl text-violet-ink">walk it with me</p>
                <h2 className="display mt-2 text-2xl leading-tight md:text-3xl">{trip.title}</h2>
                <p className="mt-3 flex items-center gap-2 text-sm text-earth">
                  <Mountain className="h-4 w-4 shrink-0" aria-hidden />
                  {dateRange(trip.startDate, trip.endDate)} · from {money(trip.price, trip.currency ?? 'usd')}
                </p>
                <p className="mt-5 inline-flex items-center gap-2 font-bold text-moss">
                  See the trip <Arrow className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                </p>
              </div>
            </Link>
          )}
          <div
            className={`reveal flex flex-col gap-6 rounded-[24px] bg-sage p-6 md:p-8 ${trip?.slug ? '' : 'md:flex-row md:items-center md:justify-between md:p-10'}`}
            style={{ '--i': 1 } as React.CSSProperties}
          >
            <div className="flex items-start gap-4">
              <Sun className="h-12 w-12 shrink-0 text-ember" />
              <div>
                <h2 className="display text-2xl md:text-3xl"><Ed id="copy.journal.storyNudgeTitle">{copy.journal.storyNudgeTitle}</Ed></h2>
                <p className="mt-3 text-olive"><Ed id="copy.journal.storyNudgeBody">{copy.journal.storyNudgeBody}</Ed></p>
              </div>
            </div>
            {/* One sign-up form on the site (footer); this glides there. */}
            <NewsletterNudge label={<Ed id="copy.journal.storyNudgeButton">{copy.journal.storyNudgeButton}</Ed>} source="story" className={`btn btn-primary shrink-0 self-start ${trip?.slug ? '' : 'md:self-auto'}`} />
          </div>
        </div>
      </section>

      {more.docs.length > 0 && (
        <section data-space="story.more" data-section="Keep reading">
          <div className="mx-auto max-w-[1440px] px-5 md:px-12 lg:px-[120px]">
            <h2 className="display text-[2.2rem]">Keep reading</h2>
          </div>
          <div className="mt-8">
            <Rail label="More stories">
              {more.docs.map((p) => (
                <StoryCard key={p.id} post={p} />
              ))}
            </Rail>
          </div>
        </section>
      )}
      </Arranged>
    </article>
  )
}

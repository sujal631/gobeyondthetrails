import { Arranged } from '@/components/site/Arranged'
import { Difficulty } from '@/components/site/Difficulty'
import { arrangeByKey, cleanLayout } from '@/lib/layout'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { showPrayerFlags } from '@/fields/prayerFlags'
import { Check, ChevronDown, Minus } from 'lucide-react'
import type { Trip } from '@/payload-types'
import { getCopy, getPayloadClient, getSettings } from '@/lib/payload'
import { isPreview } from '@/lib/preview'
import { getStripe } from '@/lib/stripe'
import { asMedia, dateRange, mediaUrl, money, nights, statusLabel, toItinerary, daysLabel } from '@/lib/format'
import { regionName } from '@/lib/regions'
import { isUpcoming } from '@/lib/places'
import { Img, SectionHead, TripCard } from '@/components/site/Cards'
import { ElevationLegend, ElevationProfile } from '@/components/site/ElevationProfile'
import { Itinerary } from '@/components/site/Itinerary'
import { BookingPanel, MobileBookingBar } from '@/components/site/BookingPanel'
import { Collage } from '@/components/site/Collage'
import { FilterBar, PageHero, RidgeBand, Spotlight } from '@/components/site/Page'
import { BookingSteps, defaultSteps } from '@/components/site/Trips'
import { Prose } from '@/components/site/Prose'
import { Rail } from '@/components/site/Rail'
import { Arrow } from '@/components/site/Brand'
import { Peak, Tent } from '@/components/site/Symbols'
import { Ed } from '@/components/site/Editable'

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }

async function getTrip(slug: string, draft: boolean) {
  const payload = await getPayloadClient()
  const res = await payload.find({
    collection: 'trips',
    where: draft ? { slug: { equals: slug } } : { and: [{ slug: { equals: slug } }, { _status: { equals: 'published' } }] },
    draft,
    overrideAccess: draft,
    limit: 1,
    depth: 2,
  })
  return res.docs[0] as Trip | undefined
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const trip = await getTrip(slug, false)
  if (!trip) return {}
  const img = mediaUrl(trip.heroImage, 'hero')
  return { title: trip.title, description: trip.summary, openGraph: { images: img ? [img] : undefined } }
}

const difficultyLabel: Record<string, string> = { easy: 'Easy', moderate: 'Moderate', challenging: 'Challenging', strenuous: 'Strenuous' }

export default async function TripPage({ params, searchParams }: Props) {
  const { slug } = await params
  const sp = await searchParams
  const trip = await getTrip(slug, await isPreview(sp))
  if (!trip) notFound()
  const [s, copy, payload] = await Promise.all([getSettings(), getCopy(), getPayloadClient()])
  const c = copy.trip
  const others = (
    await payload.find({
      collection: 'trips',
      where: { and: [{ _status: { equals: 'published' } }, { id: { not_equals: trip.id } }] },
      sort: 'startDate',
      limit: 12,
      depth: 1,
    })
  ).docs.filter(isUpcoming)

  const days = trip.days ?? []
  const maxAlt = Math.max(0, ...days.map((d) => d.altitudeM ?? 0))
  const length = nights(trip.startDate, trip.endDate) + 1
  const gallery = (trip.gallery ?? []).map(asMedia).filter(Boolean).filter((g, i, all) => all.findIndex((x) => x?.id === g?.id) === i)
  const price = money(trip.price, trip.currency ?? 'usd')
  const openForBooking = trip.status === 'open'
  const few = openForBooking && typeof trip.spotsLeft === 'number' && trip.spotsLeft > 0 && trip.spotsLeft <= 4
  const mobileLabel = openForBooking
    ? trip.bookingMode === 'partner'
      ? 'Book this trip'
      : 'Reserve a spot'
    : trip.status === 'completed'
      ? 'Trip finished'
      : 'Join the waitlist'
  const hasFaq = (trip.faq?.length ?? 0) > 0 || Boolean(trip.cancellationPolicy)
  const hasIncluded = (trip.included?.length ?? 0) > 0 || (trip.excluded?.length ?? 0) > 0
  const steps = s.tripSteps?.length ? s.tripSteps : defaultSteps

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'TouristTrip',
    name: trip.title,
    description: trip.summary,
    image: mediaUrl(trip.heroImage, 'hero') ?? undefined,
    offers: {
      '@type': 'Offer',
      price: trip.price,
      priceCurrency: (trip.currency ?? 'usd').toUpperCase(),
      availability: openForBooking ? 'https://schema.org/InStock' : 'https://schema.org/SoldOut',
      validFrom: trip.updatedAt,
    },
  }

  // A one-day trip with no itinerary keeps its schedule in the description: no "Day by day"
  // section, link or "plan is being finalised" note (those are for multi-day treks).
  const dayTrip = days.length === 0 && length <= 1

  // The "On this page" links follow the order the sections are shown in.
  const sections = arrangeByKey(
    [
      { label: c.overviewLabel, href: '#overview' },
      ...(dayTrip ? [] : [{ label: c.itineraryTitle, href: '#itinerary' }]),
      ...(hasIncluded ? [{ label: c.includedTitle, href: '#included' }] : []),
      ...(hasFaq ? [{ label: c.faqTitle, href: '#faq' }] : []),
      { label: 'Book', href: '#book' },
    ],
    cleanLayout(s.layout).sections.trip,
    (x) => ({ '#itinerary': 'trip.itinerary', '#included': 'trip.included', '#faq': 'trip.faq' })[x.href],
  )

  return (
    <div>
      <Arranged layout={s.layout} page="trip">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      {sp.cancelled === '1' && (
        <p role="status" className="fixed left-1/2 top-20 z-40 -translate-x-1/2 rounded-xl bg-cream px-4 py-2 text-sm text-[#1c1a18] shadow">
          Checkout cancelled — nothing was charged.
        </p>
      )}

      <PageHero
        media={trip.heroImage}
        photoId={`doc.trips.${trip.id}.heroImage`}
        flags={showPrayerFlags(trip)}
        eyebrow={['Group trip', trip.country, trip.region && regionName(trip.region)].filter(Boolean).join(' · ')}
        title={<span data-edit={`doc.trips.${trip.id}.title`}>{trip.title}</span>}
        sub={<span data-edit={`doc.trips.${trip.id}.summary`}>{trip.summary}</span>}
        note={
          <>
            <Ed id="copy.trip.hostedBy">{c.hostedBy}</Ed> {s.authorName}
          </>
        }
        stats={[
          { value: daysLabel(length), label: dateRange(trip.startDate, trip.endDate) },
          ...(maxAlt > 0 ? [{ value: `${maxAlt.toLocaleString('en-US')} m`, label: 'high point' }] : []),
          { value: `${trip.groupMin}–${trip.groupMax}`, label: 'travellers' },
          ...(trip.difficulty ? [{ value: difficultyLabel[trip.difficulty], label: 'difficulty', node: <Difficulty level={trip.difficulty} size="lg" /> }] : []),
        ]}
        aside={
          <Spotlight
            href="#book"
            tag={few ? `${trip.spotsLeft} spots left` : statusLabel[trip.status]}
            title={
              <>
                <span className="text-sm font-normal text-cream/75">from </span>
                {price}
                <span className="text-sm font-normal text-cream/75"> per person</span>
              </>
            }
            meta={`${dateRange(trip.startDate, trip.endDate)} · ${daysLabel(length)}`}
            cta={mobileLabel}
          />
        }
      />

      <FilterBar groups={[{ label: 'On this page', items: sections.map((x) => ({ ...x, active: false })) }]} summary={`${price} · ${dateRange(trip.startDate, trip.endDate)}`} />

      <div id="overview" data-space="trip.overview" data-section="Overview and booking" className="anchor-target mx-auto max-w-[1440px] px-5 md:px-12 lg:px-[120px]">
        {/* The summary is already in the hero; only the long description goes here. */}
        {trip.description && <Prose data={trip.description} className="prose-journal mb-14 max-w-[760px]" />}

        {(trip.highlights?.length ?? 0) > 0 && (
          <section aria-labelledby="hl" className="mb-12">
            <h2 id="hl" className="display text-3xl">
              <Ed id="copy.trip.highlightsTitle">{c.highlightsTitle}</Ed>
            </h2>
            <ul className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {trip.highlights!.map((h) => (
                // Same card as a story's highlights (★ on stone): one look for highlights everywhere.
                <li key={h.id} className="flex gap-3 rounded-[18px] bg-stone p-5 md:p-6">
                  <span className="shrink-0 text-[1.1rem] leading-[1.4] text-ember" aria-hidden>
                    ★
                  </span>
                  <span className="font-medium text-ink">{h.text}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* One row, two cards of exactly the same height (grid rows stretch both). */}
        {/* Fixed height on desktop, so every trip's overview has the same shape whatever its booking type. */}
        <div data-qa-equal className="grid gap-6 lg:min-h-[660px] lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-8">
          {days.length > 1 && maxAlt > 0 ? (
            <section className="flex min-w-0 flex-col rounded-[24px] border-[1.5px] border-edge bg-card p-6 md:p-8" aria-labelledby="ep">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <h2 id="ep" className="display text-2xl">
                  Elevation profile
                </h2>
                <p className="text-sm text-earth">
                  {daysLabel(days.length)} on the trail · high point {maxAlt.toLocaleString('en-US')} m
                </p>
              </div>
              {/* Grows to fill the card, so the row height comes from the booking panel. */}
              <ElevationProfile days={days} className="mt-5 h-0 min-h-36 w-full flex-1" />
              <ElevationLegend days={days} />
            </section>
          ) : (
            <section className="flex min-w-0 flex-col rounded-[24px] border-[1.5px] border-edge bg-card p-6 md:p-8" aria-labelledby="glance">
              <h2 id="glance" className="display text-2xl">
                At a glance
              </h2>
              <dl className="mt-6 grid gap-x-8 gap-y-5 sm:grid-cols-2">
                {[
                  ['Dates', dateRange(trip.startDate, trip.endDate)],
                  ['Length', daysLabel(length)],
                  ['Difficulty', trip.difficulty ? difficultyLabel[trip.difficulty] : 'To be confirmed'],
                  ['Group size', `${trip.groupMin}–${trip.groupMax} travellers`],
                  ['Where', [trip.country, trip.region && regionName(trip.region)].filter(Boolean).join(' · ') || '—'],
                  ['Status', statusLabel[trip.status]],
                ].map(([k, v]) => (
                  <div key={k} className="border-t border-edge pt-3">
                    <dt className="eyebrow text-earth">{k}</dt>
                    <dd className="mt-1 font-semibold">
                      {k === 'Difficulty' && trip.difficulty ? <Difficulty level={trip.difficulty} /> : v}
                    </dd>
                  </div>
                ))}
              </dl>
              <div className="mt-auto flex items-start gap-4 rounded-[18px] bg-stone p-5 md:p-6">
                <Tent className="mt-1 h-8 w-auto shrink-0 text-moss" />
                {dayTrip ? (
                  <p className="text-earth">
                    <strong className="font-semibold text-ink">One day, start to finish.</strong> Where we meet, how long we walk and
                    when we finish are all in the plan above.
                  </p>
                ) : days.length > 0 ? (
                  <p className="text-earth">
                    <strong className="font-semibold text-ink">The full plan is below.</strong>{' '}
                    <a href="#itinerary" className="font-semibold text-moss underline underline-offset-4">
                      See it day by day
                    </a>
                    , with the route, timings and what to bring.
                  </p>
                ) : (
                  <p className="text-earth">
                    <strong className="font-semibold text-ink">The day-by-day plan is being finalised.</strong> Join the waitlist or
                    ask a question and you’ll get the full route first.
                  </p>
                )}
              </div>
            </section>
          )}

          <aside aria-label="Book this trip" className="flex">
            <BookingPanel
              stripeReady={Boolean(getStripe())}
              trip={{
                slug: trip.slug!,
                title: trip.title,
                status: trip.status,
                bookingMode: trip.bookingMode,
                price: trip.price,
                currency: trip.currency ?? 'usd',
                depositPercent: trip.depositPercent ?? 25,
                spotsLeft: trip.spotsLeft,
                dates: `${dateRange(trip.startDate, trip.endDate)} · ${statusLabel[trip.status]}`,
                paymentNote: trip.paymentNote,
                singleSupplement: trip.singleSupplement,
                partnerName: trip.partner?.name,
                partnerUrl: trip.partner?.url,
              }}
            />
          </aside>
        </div>
      </div>

      {!dayTrip && (
      <section id="itinerary" data-space="trip.itinerary" data-section="Day by day" className="edge anchor-target bg-stone/60">
        <div className="mx-auto max-w-[1440px] px-5 md:px-12 lg:px-[120px]">
          <SectionHead eyebrow={<Ed id="copy.trip.itineraryEyebrow">{c.itineraryEyebrow}</Ed>} title={<Ed id="copy.trip.itineraryTitle">{c.itineraryTitle}</Ed>} />
          {days.length > 0 ? (
            <div className="mt-10">
              <Itinerary days={toItinerary(days)} />
            </div>
          ) : (
            <div className="grid gap-6 rounded-[24px] bg-card p-6 md:grid-cols-[auto_1fr_auto] md:items-center md:p-10">
              <Peak className="h-14 w-auto text-moss" />
              <div>
                <p className="display text-2xl">The route is being walked and written up</p>
                <p className="mt-1 max-w-xl text-earth">Daily distances, altitudes and where we sleep will appear here as soon as they’re confirmed.</p>
              </div>
              <Link href="/work-with-me?type=custom-trip#contact" className="btn btn-primary">
                Ask about this route
              </Link>
            </div>
          )}
        </div>
      </section>
      )}

      {hasIncluded && (
        <section id="included" data-space="trip.included" data-section="What is included" className="anchor-target mx-auto max-w-[1440px] px-5 md:px-12 lg:px-[120px]">
          <div className="grid gap-12 lg:grid-cols-[1.15fr_1fr] lg:items-center">
            {/* A trail permit: what the price covers on the ticket, what to bring on the stub,
                torn along a perforation. */}
            <div className="reveal permit relative overflow-hidden rounded-[24px] border-[1.5px] border-edge bg-card">
              {(trip.included?.length ?? 0) > 0 && (
                <div className="p-6 md:p-8">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
                    <div>
                      <p className="eyebrow text-ember-ink">In the price</p>
                      <h2 className="display mt-3 text-[1.75rem] leading-tight md:text-3xl"><Ed id="copy.trip.includedTitle">{c.includedTitle}</Ed></h2>
                    </div>
                    <span className="eyebrow rounded-lg bg-moss px-2.5 py-1.5 text-[0.68rem] text-paper">{trip.included!.length} covered</span>
                  </div>
                  <ul className="mt-6 grid gap-3.5">
                    {trip.included!.map((x) => (
                      <li key={x.id} className="flex gap-3">
                        <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-moss text-paper" aria-hidden>
                          <Check className="h-3.5 w-3.5" strokeWidth={3} />
                        </span>
                        <span>{x.text}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-7 text-sm text-earth">
                    All of this from <a href="#book" className="font-bold text-ink underline decoration-ember decoration-2 underline-offset-4">{price}</a> per person.
                  </p>
                </div>
              )}
              {(trip.included?.length ?? 0) > 0 && (trip.excluded?.length ?? 0) > 0 && (
                <div className="permit-tear" aria-hidden />
              )}
              {(trip.excluded?.length ?? 0) > 0 && (
                <div className="bg-stone/60 p-6 md:p-8">
                  <p className="eyebrow text-ember-ink">Bring or budget for</p>
                  <h2 className="display mt-3 text-2xl leading-tight"><Ed id="copy.trip.excludedTitle">{c.excludedTitle}</Ed></h2>
                  <ul className="mt-5 grid gap-3 text-earth">
                    {trip.excluded!.map((x) => (
                      <li key={x.id} className="flex gap-3">
                        <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border-[1.5px] border-dashed border-rule" aria-hidden>
                          <Minus className="h-3.5 w-3.5" strokeWidth={2.5} />
                        </span>
                        <span>{x.text}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            {gallery.length > 0 && (
              <Collage
                className="reveal reveal-right"
                photo={gallery[0]}
                flip
                note={<Ed id="copy.trip.galleryNote">{c.galleryNote}</Ed>}
                panel={
                  <div className="relative aspect-[4/3] overflow-hidden rounded-2xl sm:aspect-auto sm:h-full">
                    <Img media={gallery[1] ?? gallery[0]} sizes="340px" />
                  </div>
                }
              />
            )}
          </div>
        </section>
      )}

      <RidgeBand data-space="trip.steps" data-section="How booking works">
        <div className="relative mx-auto max-w-[1440px] px-5 md:px-12 lg:px-[120px]">
          <div className="reveal mx-auto max-w-2xl text-center">
            <p className="hand -rotate-2 text-4xl text-violet-ink"><Ed id="copy.trips.stepsNote">{copy.trips.stepsNote}</Ed></p>
            <h2 className="display mt-4 text-[2.2rem] leading-[1.08] text-olive md:text-5xl"><Ed id="copy.trips.stepsTitle">{copy.trips.stepsTitle}</Ed></h2>
          </div>
          <div className="mt-14">
            <BookingSteps steps={steps} />
          </div>
        </div>
      </RidgeBand>

      {hasFaq && (
        <section id="faq" data-space="trip.faq" data-section="Questions" className="anchor-target mx-auto max-w-[1440px] px-5 md:px-12 lg:px-[120px]">
          <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
            <div className="lg:sticky lg:top-36 lg:self-start">
              <SectionHead eyebrow="FAQ" title={<Ed id="copy.trip.faqTitle">{c.faqTitle}</Ed>} />
              <p className="mt-4 max-w-sm text-earth"><Ed id="copy.trip.faqAsk">{c.faqAsk}</Ed></p>
              <Link href="/work-with-me?type=custom-trip#contact" className="btn btn-ghost group mt-6">
                Ask a question <Arrow className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>
            <div className="grid gap-3">
              {(trip.faq ?? []).map((f) => (
                <details key={f.id} className="group rounded-[18px] border-[1.5px] border-edge bg-card p-5 transition-shadow md:p-6 open:shadow-[0_8px_24px_rgb(64_72_35/0.08)]">
                  <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 font-bold [&::-webkit-details-marker]:hidden">
                    {f.question}
                    <ChevronDown className="h-5 w-5 shrink-0 text-moss transition-transform duration-300 group-open:rotate-180" aria-hidden />
                  </summary>
                  <p className="mt-3 text-earth">{f.answer}</p>
                </details>
              ))}
              {trip.cancellationPolicy && (
                <details className="group rounded-[18px] border-[1.5px] border-edge bg-card p-5 transition-shadow md:p-6 open:shadow-[0_8px_24px_rgb(64_72_35/0.08)]">
                  <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 font-bold [&::-webkit-details-marker]:hidden">
                    Cancellation policy
                    <ChevronDown className="h-5 w-5 shrink-0 text-moss transition-transform duration-300 group-open:rotate-180" aria-hidden />
                  </summary>
                  <p className="mt-3 whitespace-pre-line text-earth">{trip.cancellationPolicy}</p>
                </details>
              )}
            </div>
          </div>
        </section>
      )}

      {others.length > 0 && (
        <section data-space="trip.more" data-section="More departures">
          <div className="mx-auto max-w-[1440px] px-5 md:px-12 lg:px-[120px]">
            <SectionHead eyebrow="Keep exploring" title={<Ed id="copy.trip.moreTitle">{c.moreTitle}</Ed>}>
              <Link href="/trips" className="btn btn-ghost self-start md:self-auto">
                All departures
              </Link>
            </SectionHead>
          </div>
          <div className="mt-8">
            <Rail label={c.moreTitle}>
              {others.map((t) => (
                <div key={t.id} className="grid h-full w-[300px] sm:w-[340px]">
                  <TripCard trip={t} />
                </div>
              ))}
            </Rail>
          </div>
        </section>
      )}

      <MobileBookingBar price={price} label={mobileLabel} />
      </Arranged>
    </div>
  )
}

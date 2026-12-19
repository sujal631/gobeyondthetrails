import { Arranged } from '@/components/site/Arranged'
import { arrangeCards } from '@/lib/layout'
import Link from 'next/link'
import { getCopy, getPayloadClient, getSettings } from '@/lib/payload'
import { asMedia, mediaUrl } from '@/lib/format'
import { DestinationTile, Img, SectionHead, StoryCard, TripCard, TripGrid } from '@/components/site/Cards'
import { Arrow } from '@/components/site/Brand'
import { CountUp, ScrollWords } from '@/components/site/Motion'
import { Rail } from '@/components/site/Rail'
import { Collage } from '@/components/site/Collage'
import { Contours } from '@/components/site/Contours'
import { Leaf, Sun, SymbolStrip, Wave } from '@/components/site/Symbols'
import { HeroFlags, PrayerFlags } from '@/components/site/PrayerFlags'
import { Ed } from '@/components/site/Editable'

export const revalidate = 60

export default async function HomePage() {
  const payload = await getPayloadClient()
  const s = await getSettings()
  const c = (await getCopy()).home
  const [trips, posts, destinations] = await Promise.all([
    payload.find({
      collection: 'trips',
      // Only trips that haven't finished yet — a past trip left on "open" must never be offered.
      where: {
        and: [
          { _status: { equals: 'published' } },
          { status: { not_equals: 'completed' } },
          { endDate: { greater_than_equal: new Date().toISOString() } },
        ],
      },
      sort: 'startDate',
      limit: 3,
      depth: 1,
    }),
    payload.find({
      collection: 'posts',
      where: { _status: { equals: 'published' } },
      sort: '-publishedAt',
      limit: 10,
      depth: 1,
    }),
    payload.find({ collection: 'destinations', where: { hidden: { not_equals: true } }, limit: 12, depth: 0, sort: 'name' }),
  ])

  const hero = asMedia(s.heroImage)
  const stats = s.stats ?? []

  return (
    <Arranged layout={s.layout} page="home">
      {/* 1 · Cinematic invitation ---------------------------------------- */}
      {/* The home hero alone is full screen: it is the front door. */}
      <section data-space="home.cover" data-section="Cover photo" className="hero-stage relative isolate flex h-[100svh] min-h-[640px] items-center justify-center text-center text-white">
        <div data-photo="settings.heroImage" className="hero-media absolute inset-0 -z-10 overflow-hidden bg-forest">
        {s.heroVideoUrl ? (
          <video
            className="ken-burns absolute inset-0 h-full w-full object-cover"
            src={s.heroVideoUrl}
            poster={mediaUrl(hero, 'hero') ?? undefined}
            autoPlay
            muted
            loop
            playsInline
            aria-hidden
          />
        ) : (
          <div className="ken-burns absolute inset-0">
            <Img media={hero} size="hero" sizes="(max-width: 767px) 250vw, 100vw" priority />
          </div>
        )}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgb(20_22_10/0.55),rgb(20_22_10/0.5)_20%,rgb(20_22_10/0.4)_45%,rgb(20_22_10/0.25)_70%)]" />
        <div className="absolute inset-x-0 top-0 h-40 scrim-b [--s:0.45]" />
        {/* Lungta across the sky: the first thing every visitor sees. */}
        {s.prayerFlagsHomeHero !== false && (
          <div data-flags="hero">
            <HeroFlags />
          </div>
        )}
        </div>

        <div className="hero-copy hero-rise mx-auto flex max-w-[760px] flex-col items-center px-6 pt-16">
          <div style={{ '--i': 0 } as React.CSSProperties}>
            <Sun className="sun-turn h-14 w-14 text-[#ffd8b8]" />
          </div>
          <h1 className="display mt-7 text-[2.9rem] leading-[1.05] sm:text-6xl lg:text-[4.6rem]" style={{ '--i': 1 } as React.CSSProperties}>
            <Ed id="settings.heroHeadline">{s.heroHeadline || 'Walk further than the map.'}</Ed>
          </h1>
          {s.heroSub && (
            <p className="mt-5 max-w-[34rem] text-pretty text-lg text-white/90" style={{ '--i': 2 } as React.CSSProperties}>
              <Ed id="settings.heroSub">{s.heroSub}</Ed>
            </p>
          )}
          <div className="mt-8 flex flex-col gap-3 sm:flex-row" style={{ '--i': 3 } as React.CSSProperties}>
            <Link href="/trips" className="btn btn-light text-[0.95rem]">
              <Ed id="copy.home.heroPrimaryButton">{c.heroPrimaryButton}</Ed>
            </Link>
            <Link href="/journal" className="btn btn-primary text-[0.95rem]">
              <Ed id="copy.home.heroSecondaryButton">{c.heroSecondaryButton}</Ed>
            </Link>
          </div>
          {s.heroNote && (
            <div style={{ '--i': 4 } as React.CSSProperties}>
              <p className="hand mt-6 -rotate-3 text-[1.9rem] text-[#ffd8b8]"><Ed id="settings.heroNote">{s.heroNote}</Ed></p>
            </div>
          )}
        </div>
        {/* Scroll cue: boot prints walking down into the page. */}
        <a href="#explore" aria-label="Scroll to explore" className={`hero-copy group absolute bottom-[4%] left-1/2 grid -translate-x-1/2 justify-items-center gap-1 rounded-full p-3 text-cream/85`}>
          <svg viewBox="0 0 28 64" className="walk-cue h-20 w-10" aria-hidden>
            {[0, 1, 2, 3].map((i) => (
              <g key={i} className="walk-print" style={{ '--i': i } as React.CSSProperties} transform={`translate(${i % 2 ? 18 : 10} ${8 + i * 15}) rotate(180)`} fill="currentColor">
                <path d="M0 -6.2 C2.6 -6.2 3.3 -3.6 3 -1.4 C2.8 0.2 2 0.9 1.9 1.6 L-1.9 1.6 C-2 0.9 -2.8 0.2 -3 -1.4 C-3.3 -3.6 -2.6 -6.2 0 -6.2 Z" />
                <path d="M-2.2 2.6 L2.2 2.6 C2.4 4.6 1.6 6.2 0 6.2 C-1.6 6.2 -2.4 4.6 -2.2 2.6 Z" />
              </g>
            ))}
          </svg>
        </a>
        {hero?.location && (
          <p className="absolute bottom-5 right-5 rounded-lg bg-black/30 px-2.5 py-1 text-xs text-white/85 backdrop-blur">
            {hero.location}
          </p>
        )}
      </section>

      {/* The home page has no sticky bar, so the scroll cue lands just below the header. */}
      <div id="explore" style={{ scrollMarginTop: 64 }} aria-hidden />

      {/* 2 · Next departures -------------------------------------------- */}
      {trips.docs.length > 0 && (
        <section data-space="home.trips" data-section="Upcoming trips" className="mx-auto max-w-[1440px] px-5 pb-20 pt-[50px] md:px-12 md:pb-28 lg:px-[120px]">
          <SectionHead eyebrow={<Ed id="copy.home.tripsEyebrow">{c.tripsEyebrow}</Ed>} title={<Ed id="copy.home.tripsTitle">{c.tripsTitle}</Ed>} note={<Ed id="copy.home.tripsNote">{c.tripsNote}</Ed>}>
            <Link href="/trips" className="btn btn-ghost group self-start md:self-auto">
              <Ed id="copy.home.tripsButton">{c.tripsButton}</Ed> <Arrow className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
            </Link>
          </SectionHead>
          <TripGrid className="mt-10">
            {arrangeCards(trips.docs, s.layout, 'home.trips').map((t, i) => (
              <TripCard key={t.id} trip={t} className="reveal" style={{ '--i': i } as React.CSSProperties} />
            ))}
          </TripGrid>
        </section>
      )}

      {/* 3 · Stories rail -------------------------------------------------- */}
      {posts.docs.length > 0 && (
        <section data-space="home.stories" data-section="Journal stories" className="pb-16 md:pb-20">
          <div className="mx-auto max-w-[1440px] px-5 md:px-12 lg:px-[120px]">
            <SectionHead eyebrow={<Ed id="copy.home.storiesEyebrow">{c.storiesEyebrow}</Ed>} title={<Ed id="copy.home.storiesTitle">{c.storiesTitle}</Ed>}>
              <p className="max-w-sm text-earth">
                <Ed id="copy.home.storiesIntro">{c.storiesIntro}</Ed>
              </p>
            </SectionHead>
          </div>
          <div className="mt-8">
            <Rail label="Latest stories">
              {arrangeCards(posts.docs, s.layout, 'home.stories').map((p) => (
                <StoryCard key={p.id} post={p} />
              ))}
            </Rail>
          </div>
        </section>
      )}

      {/* 4 · Handwritten editorial pause --------------------------------- */}
      {s.manifesto && (
        <section data-space="home.why" data-section="Why I walk" className="manifesto relative isolate mt-12 bg-sage pb-20 pt-12 md:mt-[90px] md:pb-24 md:pt-14">
          {/* Ridge line: the section rises out of the page like a mountain range. */}
          <svg
            viewBox="0 0 1440 90"
            preserveAspectRatio="none"
            className="absolute inset-x-0 bottom-full -mb-px h-[48px] w-full text-sage md:h-[90px]"
            aria-hidden
          >
            <path
              fill="currentColor"
              d="M0 90 L0 62 L120 30 L190 52 L300 8 L380 46 L470 26 L560 60 L660 20 L720 38 L800 4 L900 50 L990 28 L1080 58 L1170 16 L1250 44 L1340 24 L1440 54 L1440 90 Z"
            />
          </svg>
          {/* Lungta strung between the ridge peaks, lifted by the wind. */}
          {s.prayerFlagsBands !== false && (
            <div data-flags="bands" className="absolute inset-x-0 -top-[46px] h-[110px] [overflow-x:clip] md:-top-[66px]">
              <PrayerFlags count={10} sag={26} className="h-full md:hidden" />
              <PrayerFlags count={25} sag={40} className="hidden h-full md:block" />
            </div>
          )}
          <div className="absolute inset-0 -z-10 overflow-hidden">
            <Contours className="pointer-events-none absolute -right-40 -top-24 h-[640px] w-[640px] text-sage-line" seed={3} />
            <Contours className="pointer-events-none absolute -bottom-72 -left-56 h-[560px] w-[560px] text-sage-line" seed={9} />
          </div>
          <Leaf className="reveal reveal-left absolute left-[8%] top-10 hidden h-16 w-16 -rotate-12 text-violet-ink md:block" />
          <Wave className="reveal reveal-right absolute bottom-20 right-[10%] hidden h-12 w-20 text-violet-ink md:block" />
          <div className="relative mx-auto max-w-[760px] px-6 text-center">
            <p className="reveal hand -rotate-3 text-4xl text-violet-ink"><Ed id="copy.home.manifestoNote">{c.manifestoNote}</Ed></p>
            <div data-edit="settings.manifesto" data-long={s.manifesto}>
              <ScrollWords text={s.manifesto} className="display mt-6 text-[1.6rem] leading-[1.35] text-olive md:text-[1.95rem]" />
            </div>
          </div>
        </section>
      )}

      {/* 5 · Destinations ------------------------------------------------ */}
      {destinations.docs.length > 0 && (
        <section data-space="home.places" data-section="Places" className="pb-20 pt-16 md:pb-24 md:pt-24">
          <div className="mx-auto max-w-[1440px] px-5 md:px-12 lg:px-[120px]">
            <SectionHead eyebrow={<Ed id="copy.home.placesEyebrow">{c.placesEyebrow}</Ed>} title={<Ed id="copy.home.placesTitle">{c.placesTitle}</Ed>} />
          </div>
          <div className="mt-8">
            <Rail label="Destinations">
              {arrangeCards(destinations.docs, s.layout, 'home.places').map((d) => (
                <DestinationTile key={d.id} dest={d} />
              ))}
            </Rail>
          </div>
        </section>
      )}

      {/* 6 · Meet the author + proof ------------------------------------- */}
      <section data-space="home.about" data-section="About me" className="mx-auto max-w-[1440px] px-5 pb-20 md:px-12 md:pb-28 lg:px-[120px]">
        <div className="grid items-center gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-10">
          <div className="reveal reveal-left max-w-xl">
            <p className="eyebrow text-ember-ink">Hi, I’m {s.authorName}</p>
            <h2 className="display mt-3 text-[2.4rem] leading-[1.1] md:text-5xl">
              <Ed id="copy.home.authorHeadline">{c.authorHeadline}</Ed> <span className="text-moss"><Ed id="copy.home.authorAccent">{c.authorAccent}</Ed></span>
            </h2>
            {s.aboutShort && (
              <p className="mt-6 text-lg text-earth">
                <Ed id="settings.aboutShort">{s.aboutShort}</Ed>
              </p>
            )}
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/about" className="btn btn-primary">
                <Ed id="copy.home.authorPrimaryButton">{c.authorPrimaryButton}</Ed>
              </Link>
              <Link href="/work-with-me" className="btn btn-sand">
                <Ed id="copy.home.authorSecondaryButton">{c.authorSecondaryButton}</Ed>
              </Link>
            </div>
          </div>
          <Collage
            className="reveal reveal-right"
            photo={s.portrait}
            note={<Ed id="copy.home.collageNote">{c.collageNote}</Ed>}
            photoId="settings.portrait"
            panel={
              <div className="flex h-full flex-col">
                <p className="eyebrow text-earth"><Ed id="copy.home.fieldLogLabel">{c.fieldLogLabel}</Ed></p>
                <ul className="mt-4 grid gap-3 sm:pl-[22%]">
                  {stats.slice(0, 3).map((st) => (
                    <li key={st.id} className="border-b border-edge pb-2">
                      <CountUp value={st.value} className="display block text-2xl text-olive md:text-3xl" />
                      <span className="text-sm text-earth">{st.label}</span>
                    </li>
                  ))}
                </ul>
              </div>
            }
          />
        </div>
      </section>

      {/* 7 · Green photographic sign-off --------------------------------- */}
      <section data-space="home.signoff" data-section="Sign-off" data-photo-behind className="signoff relative isolate overflow-hidden py-28 text-center text-cream md:py-40">
        <div data-photo="settings.signoffImage" data-fallback="settings.heroImage" className="signoff-media absolute inset-0 -z-20 grayscale">
          <Img media={s.signoffImage ?? s.heroImage} size="hero" sizes="100vw" />
        </div>
        <div className="absolute inset-0 -z-10 bg-[#3d4a17]/80 mix-blend-multiply" />
        <div className="absolute inset-0 -z-10 bg-forest/40" />
        <div className="px-6">
          <SymbolStrip className="text-cream" />
        </div>
        <h2 className="reveal display mx-auto mt-8 max-w-2xl px-6 text-[2.3rem] leading-[1.1] md:text-5xl">
          <Ed id="copy.home.signoffTitle">{c.signoffTitle}</Ed>
        </h2>
        <Link href="/trips" className="btn btn-sand group mt-8">
          <Ed id="copy.home.signoffButton">{c.signoffButton}</Ed> <Arrow className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
        </Link>
      </section>
    </Arranged>
  )
}

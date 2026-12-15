import { Arranged } from '@/components/site/Arranged'
import { arrangeCards } from '@/lib/layout'
import type { Metadata } from 'next'
import Link from 'next/link'
import type { Trip } from '@/payload-types'
import { getCopy, getPayloadClient, getSettings } from '@/lib/payload'
import { dateRange } from '@/lib/format'
import { isUpcoming } from '@/lib/places'
import { DestinationTile, Img, SectionHead } from '@/components/site/Cards'
import { PageHero, RidgeBand } from '@/components/site/Page'
import { ScrollWords } from '@/components/site/Motion'
import { Prose, headingsOf } from '@/components/site/Prose'
import { Rail } from '@/components/site/Rail'
import { Arrow, SocialIcons, socialLinks } from '@/components/site/Brand'
import { Leaf, Peak, Sun } from '@/components/site/Symbols'
import { Ed } from '@/components/site/Editable'

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings()
  return { title: 'About', description: s.aboutShort ?? undefined }
}
export const revalidate = 60

export default async function AboutPage() {
  const s = await getSettings()
  const c = (await getCopy()).about
  const payload = await getPayloadClient()
  const [dests, tripsRes] = await Promise.all([
    payload.find({ collection: 'destinations', where: { hidden: { not_equals: true } }, sort: 'name', limit: 12, depth: 0 }),
    payload.find({ collection: 'trips', where: { _status: { equals: 'published' } }, sort: 'startDate', pagination: false, depth: 0 }),
  ])
  const next = (tripsRes.docs as Trip[]).filter(isUpcoming).find((t) => t.status === 'open')
  const name = s.authorName || 'there'
  const firstName = name.split(' ')[0]
  const chapters = headingsOf(s.aboutStory)
  const socials = socialLinks(s.socials)

  return (
    <Arranged layout={s.layout} page="about">
      <PageHero
        media={s.aboutHero ?? s.heroImage}
        photoId="settings.aboutHero"
        photoFallback="settings.heroImage"
        eyebrow="About"
        title={
          <>
            Hi, I’m {firstName}. <br />
            <span className="text-[#d8dab3]"><Ed id="copy.about.heroAccent">{c.heroAccent}</Ed></span>
          </>
        }
        sub={s.aboutShort ? <Ed id="settings.aboutShort">{s.aboutShort}</Ed> : undefined}
        stats={(s.stats ?? []).map((st) => ({ value: st.value, label: st.label }))}
        aside={
          <figure className="relative mx-auto hidden w-[260px] rotate-[3deg] rounded-[20px] bg-white p-3 pb-14 shadow-[0_24px_60px_rgb(0_0_0/0.35)] lg:block">
            <div data-photo="settings.portrait" className="relative aspect-[4/5] overflow-hidden rounded-[12px] bg-stone">
              <Img media={s.portrait} sizes="260px" />
            </div>
            <figcaption className="hand absolute bottom-3 left-0 right-0 text-center text-3xl text-[#1c1a18]"><Ed id="copy.about.portraitNote">{c.portraitNote}</Ed></figcaption>
            <Sun className="absolute -right-7 -top-7 h-16 w-16 text-ember" />
          </figure>
        }
      />

      <section data-space="about.story" data-section="My story" className="mx-auto grid max-w-[1440px] gap-12 px-5 pb-16 pt-[50px] md:px-12 md:pb-24 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-16 lg:px-[120px]">
        <aside className="lg:sticky lg:top-28 lg:self-start">
          {/* Portrait for phones (the hero polaroid shows on desktop). */}
          <figure className="relative mb-10 w-[220px] rotate-[-2deg] rounded-[18px] bg-white p-2.5 pb-12 shadow-[0_16px_40px_rgb(64_72_35/0.18)] lg:hidden">
            <div data-photo="settings.portrait" className="relative aspect-[4/5] overflow-hidden rounded-[10px] bg-stone">
              <Img media={s.portrait} sizes="220px" />
            </div>
            <figcaption className="hand absolute bottom-2 left-0 right-0 text-center text-2xl text-[#1c1a18]"><Ed id="copy.about.portraitNote">{c.portraitNote}</Ed></figcaption>
          </figure>

          {chapters.length > 1 && (
            <nav aria-label="In this story" className="mb-10">
              <p className="eyebrow text-ember-ink">In this story</p>
              <ol className="mt-4 grid gap-1 border-l-2 border-edge">
                {chapters.map((c) => (
                  <li key={c.id}>
                    <a href={`#${c.id}`} className="-ml-[2px] block border-l-2 border-transparent py-1.5 pl-4 text-earth transition-colors hover:border-moss hover:text-ink">
                      {c.text}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          )}

          {socials.length > 0 && (
            <div className="mb-10">
              <p className="eyebrow text-ember-ink">Follow along</p>
              <SocialIcons links={socials} className="-ml-1 mt-3" itemClassName="bg-stone text-olive hover:bg-moss hover:text-paper" />
            </div>
          )}

          <Link href="/trips" className="btn btn-primary group">
            Trek with me <Arrow className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </aside>

        <article className="max-w-[680px]">
          <p className="hand -rotate-2 text-4xl text-violet-ink"><Ed id="copy.about.storyNote">{c.storyNote}</Ed></p>
          {s.aboutStory ? (
            <Prose data={s.aboutStory} className="prose-journal mt-6" />
          ) : (
            <p className="mt-6 text-earth">Write your story in Studio → Site settings → About page.</p>
          )}
        </article>
      </section>

      {s.manifesto && (
        <RidgeBand data-space="about.why" data-section="Why I walk" flags={s.prayerFlagsBands !== false} className="manifesto pb-20 pt-12 md:pb-24 md:pt-14">
          <Leaf className="reveal reveal-left absolute left-[8%] top-10 hidden h-16 w-16 -rotate-12 text-violet-ink md:block" />
          <div className="relative mx-auto max-w-[760px] px-6 text-center">
            <p className="reveal hand -rotate-3 text-4xl text-violet-ink">why I walk</p>
            <ScrollWords text={s.manifesto} className="display mt-6 text-[1.6rem] leading-[1.35] text-olive md:text-[1.95rem]" />
          </div>
        </RidgeBand>
      )}

      {dests.docs.length > 0 && (
        <section data-space="about.places" data-section="Places" className="pt-20 md:pt-24">
          <div className="mx-auto max-w-[1440px] px-5 md:px-12 lg:px-[120px]">
            <SectionHead eyebrow={<Ed id="copy.about.placesEyebrow">{c.placesEyebrow}</Ed>} title={<Ed id="copy.about.placesTitle">{c.placesTitle}</Ed>} />
          </div>
          <div className="mt-8">
            <Rail label="Destinations">
              {arrangeCards(dests.docs, s.layout, 'about.places').map((d) => (
                <DestinationTile key={d.id} dest={d} />
              ))}
            </Rail>
          </div>
        </section>
      )}

      <section data-space="about.next" data-section="Trek and work with me" className="mx-auto max-w-[1440px] px-5 py-20 md:px-12 md:py-24 lg:px-[120px]">
        <div className="grid gap-5 lg:grid-cols-2">
          <Link href={next ? `/trips/${next.slug}` : '/trips'} className="reveal group relative isolate flex min-h-[260px] flex-col justify-between overflow-hidden rounded-[24px] bg-forest p-8 text-cream md:p-10">
            <Peak className="absolute -bottom-6 -right-6 -z-10 h-48 w-auto text-cream/10 transition-transform duration-700 ease-[var(--ease-expo)] group-hover:-translate-y-2" />
            <div>
              <p className="eyebrow text-sand">Trek with me</p>
              <h2 className="display mt-3 text-3xl md:text-4xl">{next ? next.title : 'Small groups, big passes.'}</h2>
              <p className="mt-3 max-w-md text-cream/85">
                {next ? `${dateRange(next.startDate, next.endDate)} · ${next.groupMin}–${next.groupMax} travellers` : 'See every upcoming departure.'}
              </p>
            </div>
            <p className="mt-8 inline-flex items-center gap-2 font-bold text-sand">
              {next ? 'See this trip' : 'See trips'} <Arrow className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
            </p>
          </Link>
          <Link href="/work-with-me" className="reveal group flex min-h-[260px] flex-col justify-between rounded-[24px] bg-stone p-8 md:p-10" style={{ '--i': 1 } as React.CSSProperties}>
            <div>
              <p className="eyebrow text-ember-ink"><Ed id="copy.about.workEyebrow">{c.workEyebrow}</Ed></p>
              <h2 className="display mt-3 text-3xl md:text-4xl"><Ed id="copy.about.workTitle">{c.workTitle}</Ed></h2>
              <p className="mt-3 max-w-md text-earth"><Ed id="copy.about.workBody">{c.workBody}</Ed></p>
            </div>
            <p className="mt-8 inline-flex items-center gap-2 font-bold text-moss">
              Let’s talk <Arrow className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
            </p>
          </Link>
        </div>
      </section>
    </Arranged>
  )
}

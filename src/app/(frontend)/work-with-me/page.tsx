import { Arranged } from '@/components/site/Arranged'
import { arrangeCards } from '@/lib/layout'
import type { Metadata } from 'next'
import Link from 'next/link'
import { getCopy, getPayloadClient, getSettings } from '@/lib/payload'
import { SectionHead, StoryCard } from '@/components/site/Cards'
import { PageHero, RidgeBand } from '@/components/site/Page'
import { BookingSteps } from '@/components/site/Trips'
import { InquiryForm } from '@/components/site/Forms'
import { Rail } from '@/components/site/Rail'
import { Arrow, SocialIcons, socialLinks } from '@/components/site/Brand'
import { Peak, Sun, Tent } from '@/components/site/Symbols'
import { Ed } from '@/components/site/Editable'

export const metadata: Metadata = {
  title: 'Work with me',
  description: 'Brand partnerships, tourism collaborations and private treks.',
}

type SP = Promise<Record<string, string | string[] | undefined>>
const TYPES = ['brand', 'property', 'custom-trip', 'hi']

export default async function WorkWithMePage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams
  const [s, copy, payload] = await Promise.all([getSettings(), getCopy(), getPayloadClient()])
  const c = copy.work
  const posts = await payload.find({ collection: 'posts', where: { _status: { equals: 'published' } }, sort: '-publishedAt', limit: 8, depth: 1 })
  const type = typeof sp.type === 'string' && TYPES.includes(sp.type) ? sp.type : 'brand'
  const socials = socialLinks(s.socials)

  const services = [
    { title: <Ed id="copy.work.service1Title"><Ed id="copy.work.service1Title">{c.service1Title}</Ed></Ed>, body: <Ed id="copy.work.service1Body"><Ed id="copy.work.service1Body">{c.service1Body}</Ed></Ed>, type: 'brand', Icon: Sun, tone: 'bg-lavender' },
    { title: <Ed id="copy.work.service2Title"><Ed id="copy.work.service2Title">{c.service2Title}</Ed></Ed>, body: <Ed id="copy.work.service2Body"><Ed id="copy.work.service2Body">{c.service2Body}</Ed></Ed>, type: 'property', Icon: Peak, tone: 'bg-[#d8dab3]' },
    { title: <Ed id="copy.work.service3Title"><Ed id="copy.work.service3Title">{c.service3Title}</Ed></Ed>, body: <Ed id="copy.work.service3Body"><Ed id="copy.work.service3Body">{c.service3Body}</Ed></Ed>, type: 'custom-trip', Icon: Tent, tone: 'bg-peach' },
  ]
  const steps = [1, 2, 3, 4].map((n) => ({
    title: <Ed id={`copy.work.step${n}Title`}>{c[`step${n}Title` as keyof typeof c]}</Ed>,
    body: <Ed id={`copy.work.step${n}Body`}>{c[`step${n}Body` as keyof typeof c]}</Ed>,
  }))

  return (
    <Arranged layout={s.layout} page="work">
      <PageHero
        media={s.workHero ?? s.heroImage}
        photoId="settings.workHero"
        photoFallback="settings.heroImage"
        eyebrow={<Ed id="copy.work.heroEyebrow">{c.heroEyebrow}</Ed>}
        title={<Ed id="copy.work.heroTitle">{c.heroTitle}</Ed>}
        sub={<Ed id="copy.work.heroSub">{c.heroSub}</Ed>}
        note={<Ed id="copy.work.heroNote">{c.heroNote}</Ed>}
        actions={
          <>
            <Link href="#contact" className="btn btn-light">
              Start a conversation
            </Link>
            <Link href="#work" className="btn border-[1.5px] border-cream/40 text-cream hover:bg-cream/10">
              See recent work
            </Link>
          </>
        }
      />

      <section data-space="work.services" data-section="Services" className="mx-auto max-w-[1440px] px-5 pb-16 pt-[50px] md:px-12 md:pb-24 lg:px-[120px]">
        <SectionHead eyebrow={<Ed id="copy.work.servicesEyebrow">{c.servicesEyebrow}</Ed>} title={<Ed id="copy.work.servicesTitle">{c.servicesTitle}</Ed>} />
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {services.map(({ title, body, type: t, Icon, tone }, i) => (
            <Link
              key={t}
              href={`/work-with-me?type=${t}#contact`}
              scroll={false}
              className={`reveal group flex min-h-[300px] flex-col rounded-[24px] p-8 text-[#1c1a18] transition-[translate,box-shadow] duration-300 ease-[var(--ease-expo)] hover:-translate-y-1 hover:shadow-[0_16px_40px_rgb(64_72_35/0.14)] ${tone}`}
              style={{ '--i': i } as React.CSSProperties}
            >
              <Icon className="h-12 w-auto self-start text-[#404823] transition-[rotate] duration-300 group-hover:-rotate-6" />
              <h3 className="display mt-auto pt-10 text-[1.7rem] leading-tight">{title}</h3>
              <p className="mt-2 text-[#3f3a33]">{body}</p>
              <p className="mt-6 inline-flex items-center gap-2 font-bold text-[#404823]">
                Enquire <Arrow className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
              </p>
            </Link>
          ))}
        </div>
      </section>

      <RidgeBand data-space="work.steps" data-section="How we work" className="pb-20 pt-12 md:pb-24 md:pt-14">
        <div className="relative mx-auto max-w-[1440px] px-5 md:px-12 lg:px-[120px]">
          <div className="reveal mx-auto max-w-2xl text-center">
            <p className="hand -rotate-2 text-4xl text-violet-ink"><Ed id="copy.work.stepsNote">{c.stepsNote}</Ed></p>
            <h2 className="display mt-3 text-[2.2rem] leading-[1.08] text-olive md:text-5xl"><Ed id="copy.work.stepsTitle">{c.stepsTitle}</Ed></h2>
          </div>
          <div className="mt-14">
            <BookingSteps steps={steps} />
          </div>
        </div>
      </RidgeBand>

      {posts.docs.length > 0 && (
        <section id="work" data-space="work.recent" data-section="Recent work" className="anchor-target pt-20 md:pt-24">
          <div className="mx-auto max-w-[1440px] px-5 md:px-12 lg:px-[120px]">
            <SectionHead eyebrow={<Ed id="copy.work.proofEyebrow">{c.proofEyebrow}</Ed>} title={<Ed id="copy.work.proofTitle">{c.proofTitle}</Ed>}>
              <Link href="/journal" className="btn btn-ghost self-start md:self-auto">
                The whole journal
              </Link>
            </SectionHead>
          </div>
          <div className="mt-8">
            <Rail label={c.proofTitle}>
              {arrangeCards(posts.docs, s.layout, 'work.recent').map((p) => (
                <StoryCard key={p.id} post={p} />
              ))}
            </Rail>
          </div>
        </section>
      )}

      <section id="contact" data-space="work.contact" data-section="Contact" className="mx-auto max-w-[1440px] anchor-target px-5 py-20 md:px-12 md:py-24 lg:px-[120px]">
        <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <SectionHead eyebrow={<Ed id="copy.work.contactEyebrow">{c.contactEyebrow}</Ed>} title={<Ed id="copy.work.contactTitle">{c.contactTitle}</Ed>} />
            <p className="mt-4 max-w-sm text-earth"><Ed id="copy.work.contactBody">{c.contactBody}</Ed></p>
            {s.contactEmail && (
              <p className="mt-6">
                Or email{' '}
                <a className="font-semibold text-moss underline underline-offset-4" href={`mailto:${s.contactEmail}`}>
                  {s.contactEmail}
                </a>
              </p>
            )}
            {socials.length > 0 && <SocialIcons links={socials} className="-ml-1 mt-6" itemClassName="bg-stone text-olive hover:bg-moss hover:text-paper" />}
            <p className="hand mt-8 -rotate-2 text-3xl text-violet-ink"><Ed id="copy.work.contactNote">{c.contactNote}</Ed></p>
          </div>
          <div className="reveal rounded-[24px] border-[1.5px] border-edge bg-card p-6 shadow-[0_10px_30px_rgb(64_72_35/0.06)] md:p-10">
            <InquiryForm key={type} defaultType={type} />
          </div>
        </div>
      </section>
    </Arranged>
  )
}

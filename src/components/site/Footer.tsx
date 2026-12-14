import Link from 'next/link'
import { Suspense } from 'react'
import type { Setting } from '@/payload-types'
import type { Copy } from '@/globals/copyDefaults'
import { getPayloadClient } from '@/lib/payload'
import { FooterLinks, BackToTop, type FooterCol } from './FooterLinks'
import { NewsletterForm } from './Forms'
import { Logo, SocialIcons, socialLinks } from './Brand'
import { FootprintLine } from './Footprints'
import { Ed } from '@/components/site/Editable'

// Journal links point at the stories section, so they land on the results from anywhere.
const cols: FooterCol[] = [
  {
    title: 'Read',
    links: [
      { href: '/journal#stories', label: 'All stories' },
      { href: '/journal?kind=guide#stories', label: 'Trek guides' },
      { href: '/journal?kind=itinerary#stories', label: 'Itineraries' },
      { href: '/journal?kind=gear#stories', label: 'Gear' },
    ],
  },
  {
    title: 'Travel',
    links: [
      { href: '/trips', label: 'Upcoming trips' },
      { href: '/destinations', label: 'Destinations' },
      { href: '/journal?region=himalaya#stories', label: 'Himalayas' },
      { href: '/journal?region=andes#stories', label: 'Andes' },
    ],
  },
  {
    title: 'About',
    links: [
      { href: '/about', label: 'My story' },
      { href: '/work-with-me', label: 'Work with me' },
      { href: '/work-with-me#contact', label: 'Contact', section: true },
    ],
  },
]

/** Only show a subscriber count once it says something (and only real numbers). */
const SHOW_COUNT_FROM = 25

/**
 * The end of every visit (peak-end rule): a ridge rising from the page, a clear
 * newsletter band, the map of the site, and a trail of boot prints.
 * 8-point spacing; every link is a 44px touch target on phones.
 */
export async function Footer({ settings, copy }: { settings: Setting; copy: Copy['footer'] }) {
  const socials = socialLinks(settings.socials)
  const payload = await getPayloadClient()
  const { totalDocs: subscribers } = await payload.count({ collection: 'subscribers' }).catch(() => ({ totalDocs: 0 }))
  const rounded = subscribers >= 100 ? Math.floor(subscribers / 50) * 50 : Math.floor(subscribers / 5) * 5
  const subscriberLine = subscribers >= SHOW_COUNT_FROM ? copy.subscriberLine.replace('{count}', rounded.toLocaleString('en-US')) : null

  return (
    <footer className="tokens-light relative bg-night text-paper">
      {/* The last ridge on the trail: the footer rises out of the page like a mountain range. */}
      <svg viewBox="0 0 1440 90" preserveAspectRatio="none" className="absolute inset-x-0 bottom-full -mb-px h-[48px] w-full text-night md:h-[80px]" aria-hidden>
        <path
          fill="currentColor"
          d="M0 90 L0 58 L110 34 L200 54 L290 14 L370 44 L480 22 L570 56 L650 26 L730 40 L820 6 L910 46 L1000 30 L1090 58 L1180 20 L1260 42 L1350 28 L1440 50 L1440 90 Z"
        />
      </svg>

      <div data-space="site.footer" data-section="Footer" className="mx-auto max-w-[1440px] px-5 pb-8 pt-6 md:px-12 md:pb-10 md:pt-10 lg:px-[120px]">
        {/* Tier 1 — the invitation: one clear action with room around it. */}
        {/* The site's one sign-up form. Nudges on other pages glide here (#newsletter). */}
        <div id="newsletter" className="grid gap-6 rounded-[24px] border border-white/10 bg-white/[0.04] p-6 md:p-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)] lg:items-center lg:gap-12">
          <div className="max-w-xl">
            <p className="hand -rotate-2 text-3xl text-sand"><Ed id="copy.footer.newsletterNote">{copy.newsletterNote}</Ed></p>
            <h2 className="display mt-2 text-[1.75rem] leading-[1.1] text-paper md:text-[2.1rem]"><Ed id="copy.footer.newsletterTitle">{copy.newsletterTitle}</Ed></h2>
            <p className="mt-2 leading-relaxed text-paper/75"><Ed id="copy.footer.newsletterBody">{copy.newsletterBody}</Ed></p>
          </div>
          <div>
            <NewsletterForm source="footer" tone="dark" />
            {subscriberLine && <p className="mt-4 text-sm text-paper/60">{subscriberLine}</p>}
          </div>
        </div>

        {/* Tier 2 — the map: brand on the left, link columns on the right with generous gaps. */}
        <div className="mt-10 grid gap-8 md:mt-12 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-16">
          <div className="max-w-sm">
            <Link href="/" className="inline-flex text-sand [&_.display]:text-paper" aria-label={`${settings.siteName} — home`}>
              <Logo name={settings.siteName} markClassName="h-8 w-auto" />
            </Link>
            <p className="mt-4 text-[0.95rem] leading-relaxed text-paper/75"><Ed id="copy.footer.blurb">{copy.blurb}</Ed></p>
            {socials.length > 0 && (
              <SocialIcons links={socials} className="mt-4" itemClassName="bg-white/[0.06] text-paper/80 hover:bg-sand hover:text-night" />
            )}
          </div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-6 sm:grid-cols-3 sm:gap-x-12 lg:flex lg:gap-x-16 xl:gap-x-20">
            <Suspense fallback={null}>
              <FooterLinks cols={cols} />
            </Suspense>
          </div>
        </div>

        {/* A short trail of boot prints, appearing one by one when the footer comes into view. */}
        {/* reveal-trigger (not reveal): only the prints animate in; the trail itself never moves,
            because at the bottom of the page a scroll-driven rise could never finish. */}
        <div className="footer-trail reveal-trigger mt-[22px] text-sand/40 md:mt-[38px]" aria-hidden>
          <FootprintLine width={360} height={36} className="h-9 w-full md:hidden" />
          <FootprintLine width={1200} height={36} className="hidden h-9 w-full md:block" />
        </div>

        <div className="mt-3 flex flex-col gap-2 text-sm text-paper/60 md:mt-2 md:flex-row md:items-center md:justify-between">
          <p>
            © {new Date().getFullYear()} {settings.siteName}. <Ed id="copy.footer.credit">{copy.credit}</Ed>
          </p>
          <BackToTop label={copy.backToTop} />
        </div>

      </div>
    </footer>
  )
}

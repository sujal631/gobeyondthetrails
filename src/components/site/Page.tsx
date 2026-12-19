import Link from 'next/link'
import type { ReactNode } from 'react'
import { Img } from './Cards'
import { Contours } from './Contours'
import { CountUp } from './Motion'
import { HeroFlags, PrayerFlags } from './PrayerFlags'
import { Arrow } from './Brand'

/* ------------------------------------------------------------------ */
/* Photo hero for index pages. Same behaviour as the home hero: the     */
/* photo shrinks into a rounded card and the words drift away as you    */
/* scroll (classes hero-stage / hero-media / hero-copy).                */

export function PageHero({
  media,
  eyebrow,
  title,
  sub,
  note,
  actions,
  aside,
  stats = [],
  flags = false,
  photoId,
  photoFallback,
}: {
  media: unknown
  eyebrow: ReactNode
  title: ReactNode
  sub?: ReactNode
  note?: ReactNode
  actions?: ReactNode
  aside?: ReactNode
  /** `node` replaces the counted number (e.g. the difficulty meter). */
  stats?: { value: string; label: string; node?: ReactNode }[]
  /** Prayer flags across the sky: only for Himalayan pages. */
  flags?: boolean
  /** Where the photo comes from, for the Studio's on-page editor. */
  photoId?: string
  /** Where the photo comes from while this page has no cover of its own. */
  photoFallback?: string
}) {
  // A zero ("0 stories") reads as a dead end; only show numbers that say something.
  const shownStats = stats.filter((s) => s.value.trim() !== '0')
  return (
    <section className="hero-stage hero-size relative isolate flex items-end text-cream">
      <div data-photo={photoId} data-fallback={photoFallback} className="hero-media absolute inset-0 -z-10 overflow-hidden bg-forest">
        <div className="ken-burns absolute inset-0">
          <Img media={media} size="hero" sizes="(max-width: 767px) 250vw, 100vw" priority />
        </div>
        <div className="absolute inset-0 scrim-hero" />
        <div className="absolute inset-0 scrim-side" />
        {flags && <HeroFlags />}
      </div>

      <div className="hero-copy mx-auto grid w-full max-w-[1440px] gap-10 px-5 pb-12 md:px-12 md:pb-16 lg:grid-cols-[1fr_auto] lg:items-end lg:px-[120px]">
        {/* Each line rises in turn, the same rhythm as the home hero. */}
        <div className="hero-rise max-w-3xl">
          <p className="eyebrow text-sand" style={{ '--i': 0 } as React.CSSProperties}>
            {eyebrow}
          </p>
          <h1 className="display mt-4 text-[2.7rem] leading-[1.02] sm:text-6xl lg:text-[4.4rem]" style={{ '--i': 1 } as React.CSSProperties}>
            {title}
          </h1>
          {sub && (
            <p className="mt-5 max-w-xl text-lg text-cream/90" style={{ '--i': 2 } as React.CSSProperties}>
              {sub}
            </p>
          )}
          {note && (
            <p className="hand mt-4 -rotate-2 text-[1.9rem] text-[#ffd8b8]" style={{ '--i': 3 } as React.CSSProperties}>
              {note}
            </p>
          )}
          {actions && (
            <div className="mt-8 flex flex-wrap gap-3" style={{ '--i': 4 } as React.CSSProperties}>
              {actions}
            </div>
          )}
          {shownStats.length > 0 && (
            <dl style={{ '--i': 5 } as React.CSSProperties} className="mt-9 flex flex-wrap gap-x-10 gap-y-4 border-t border-cream/20 pt-6">
              {shownStats.map((s) => (
                <div key={s.label}>
                  <dt className="sr-only">{s.label}</dt>
                  <dd>
                    {s.node ? (
                      <span className="display flex h-9 items-center text-3xl md:h-10 md:text-4xl">{s.node}</span>
                    ) : (
                      <CountUp value={s.value} className="display block text-3xl md:text-4xl" />
                    )}
                    <span className="mt-1 block text-sm text-cream/75" aria-hidden>
                      {s.label}
                    </span>
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </div>
        {aside && <div className="hero-aside">{aside}</div>}
      </div>
    </section>
  )
}

/**
 * Spotlight: the one thing on a hero we want people to click (latest story,
 * next departure). Photo thumbnail, live tag, the facts, and a real button —
 * with a slow light travelling round its border so the eye finds it.
 */
export function Spotlight({
  href,
  tag,
  media,
  title,
  meta,
  body,
  cta,
  badge,
}: {
  href: string
  tag: string
  media?: unknown
  title: ReactNode
  meta?: ReactNode
  body?: ReactNode
  cta: string
  badge?: ReactNode
}) {
  return (
    <Link href={href} className="spotlight group relative block w-full max-w-[400px] rounded-[28px] p-[1.5px] text-cream">
      <span className="spotlight-glow" aria-hidden />
      <span className="relative block overflow-hidden rounded-[26.5px] bg-[rgb(24_27_14/0.72)] backdrop-blur-xl">
        <span className="flex gap-4 p-4 pb-0">
          {media !== undefined && (
            <span className="relative block h-[88px] w-[88px] shrink-0 overflow-hidden rounded-[18px] bg-forest">
              <Img media={media} sizes="88px" className="transition-transform duration-700 ease-[var(--ease-expo)] group-hover:scale-110" />
            </span>
          )}
          <span className="min-w-0 flex-1 pt-1">
            <span className="flex items-center gap-2">
              <span className="relative flex h-2.5 w-2.5" aria-hidden>
                <span className="spotlight-ping absolute inline-flex h-full w-full rounded-full bg-citron" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-citron" />
              </span>
              <span className="eyebrow min-w-0 truncate text-[0.68rem] text-sand">{tag}</span>
              {/* Beside the tag where there's room; on phones it would wrap, so it sits under the facts. */}
              {badge && <span className="ml-auto hidden shrink-0 whitespace-nowrap sm:inline-flex">{badge}</span>}
            </span>
            <span className="display mt-2 line-clamp-2 block text-[1.35rem] leading-[1.15]">{title}</span>
            {meta && <span className="mt-1.5 block text-sm text-cream/75">{meta}</span>}
            {badge && <span className="mt-2 inline-flex whitespace-nowrap sm:hidden">{badge}</span>}
          </span>
        </span>
        {body && <span className="block px-4 pt-3 text-sm text-cream/85">{body}</span>}
        <span className="block p-4">
          <span className="flex min-h-12 items-center justify-between gap-3 rounded-[16px] bg-cream px-5 font-bold text-[#1c1a18] transition-colors duration-300 group-hover:bg-sand">
            {cta}
            <span className="spotlight-arrow grid h-8 w-8 place-items-center rounded-full bg-[#1c1a18] text-cream">
              <Arrow className="h-4 w-4" />
            </span>
          </span>
        </span>
      </span>
    </Link>
  )
}

/* ------------------------------------------------------------------ */
/* Sage band that rises out of the page with a ridge-line edge.         */

export function RidgeBand({
  children,
  className = '',
  id,
  flags = false,
  ...data
}: {
  children: ReactNode
  className?: string
  id?: string
  flags?: boolean
  'data-space'?: string
  'data-section'?: string
}) {
  return (
    <section {...data} id={id} className={`ridge-band edge relative isolate bg-sage ${className}`}>
      <svg viewBox="0 0 1440 90" preserveAspectRatio="none" className="absolute inset-x-0 bottom-full -mb-px h-[48px] w-full text-sage md:h-[90px]" aria-hidden>
        <path
          fill="currentColor"
          d="M0 90 L0 62 L120 30 L190 52 L300 8 L380 46 L470 26 L560 60 L660 20 L720 38 L800 4 L900 50 L990 28 L1080 58 L1170 16 L1250 44 L1340 24 L1440 54 L1440 90 Z"
        />
      </svg>
      {/* Lungta strung between the ridge peaks, lifted by the wind. */}
      {flags && (
        <div className="absolute inset-x-0 -top-[46px] h-[110px] [overflow-x:clip] md:-top-[66px]">
          <PrayerFlags count={10} sag={26} className="h-full md:hidden" />
          <PrayerFlags count={25} sag={40} className="hidden h-full md:block" />
        </div>
      )}
      <div className="absolute inset-0 -z-10 overflow-hidden">
        <Contours className="pointer-events-none absolute -right-40 -top-24 h-[640px] w-[640px] text-sage-line" seed={4} />
        <Contours className="pointer-events-none absolute -bottom-72 -left-56 h-[560px] w-[560px] text-sage-line" seed={11} />
      </div>
      {children}
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Sticky filter bar: pill links with counts, scrolls sideways on phones. */

export type Filter = { label: string; href: string; active: boolean; count?: number }

export type FilterGroup = { label: string; items: Filter[]; menu?: string }

export function FilterBar({ groups, summary }: { groups: FilterGroup[]; summary?: ReactNode }) {
  return (
    <div className="sticky top-16 z-30 border-b border-edge bg-paper/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1440px] items-center gap-3 px-5 md:gap-6 md:px-12 lg:px-[120px]">
        {/* Pill groups scroll sideways on small screens (faded edge hints there is more). */}
        <div className="no-scrollbar flex min-w-0 flex-1 items-center gap-2 overflow-x-auto py-3 [mask-image:linear-gradient(90deg,#000_82%,transparent)] md:[mask-image:none]">
          {groups
            .filter((g) => !g.menu)
            .map((g, gi) => (
              <div key={g.label} role="group" aria-label={g.label} className="flex shrink-0 items-center gap-2">
                {gi > 0 && <span className="mx-2 h-6 w-px shrink-0 bg-edge" aria-hidden />}
                {g.items.map((f) => (
                  <Link
                    key={f.href}
                    href={f.href}
                    aria-current={f.active ? 'true' : undefined}
                    className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-[14px] px-4 text-sm font-semibold transition-colors duration-200 ${
                      f.active ? 'bg-moss text-paper shadow-[inset_0_1px_0_rgb(255_255_255/0.18)]' : 'text-ink hover:bg-stone'
                    }`}
                  >
                    {f.label}
                    {typeof f.count === 'number' && (
                      <span
                        className={`grid min-w-6 place-items-center rounded-lg px-1.5 py-0.5 text-[0.7rem] tabular-nums ${
                          f.active ? 'bg-paper/20 text-paper' : 'bg-stone text-earth'
                        }`}
                      >
                        {f.count}
                      </span>
                    )}
                  </Link>
                ))}
              </div>
            ))}
        </div>
        {/* Menus live outside the scroller so their panel is never clipped. */}
        {groups
          .filter((g) => g.menu)
          .map((g) => (
            <div key={g.label} role="group" aria-label={g.label} className="shrink-0">
              <FilterMenu name={g.menu!} items={g.items} />
            </div>
          ))}
        {summary && <p className="hidden shrink-0 text-sm text-earth xl:block">{summary}</p>}
      </div>
    </div>
  )
}

/** Compact dropdown for a long filter group (e.g. regions). Works without JavaScript. */
function FilterMenu({ name, items }: { name: string; items: Filter[] }) {
  const active = items.find((f) => f.active)
  return (
    <details key={active?.href ?? 'all'} className="filter-menu group/menu relative shrink-0">
      <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-[14px] border-[1.5px] border-edge bg-card px-4 text-sm font-semibold transition-colors hover:border-olive [&::-webkit-details-marker]:hidden">
        <span className="hidden text-earth sm:inline">{name}:</span> {active?.label ?? items[0]?.label}
        <svg viewBox="0 0 12 8" className="h-2 w-3 transition-transform duration-200 group-open/menu:rotate-180" aria-hidden>
          <path d="M1 1.5 L6 6.5 L11 1.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </summary>
      <div className="absolute right-0 top-[calc(100%+8px)] z-50 grid w-[min(17rem,calc(100vw-2.5rem))] gap-1 rounded-[20px] border border-edge bg-paper p-2 shadow-[0_20px_50px_rgb(64_72_35/0.18)] md:left-0 md:right-auto">
        {items.map((f) => (
          <Link
            key={f.href}
            href={f.href}
            aria-current={f.active ? 'true' : undefined}
            className={`flex min-h-11 items-center justify-between rounded-[12px] px-3 text-sm font-semibold ${f.active ? 'bg-moss text-paper' : 'hover:bg-stone'}`}
          >
            {f.label}
            {typeof f.count === 'number' && <span className={`tabular-nums ${f.active ? 'text-paper/80' : 'text-earth'}`}>{f.count}</span>}
          </Link>
        ))}
      </div>
    </details>
  )
}

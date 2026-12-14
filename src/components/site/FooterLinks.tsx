'use client'

import Link from 'next/link'
import { Arrow } from './Brand'
import { usePathname, useSearchParams } from 'next/navigation'

export type FooterCol = { title: string; links: { href: string; label: string; section?: boolean }[] }

/** Same path and same query = the page you're on. Section-only links (e.g. #contact) are never "current". */
const isCurrent = (href: string, pathname: string, search: URLSearchParams, section?: boolean) => {
  if (section) return false
  const u = new URL(href, 'http://x')
  if (u.pathname !== pathname) return false
  const a = [...u.searchParams.entries()].sort().join('&')
  const b = [...search.entries()].sort().join('&')
  return a === b
}

/** Footer link columns. The link for the current page is shown as "you are here" and isn't clickable. */
export function FooterLinks({ cols }: { cols: FooterCol[] }) {
  const pathname = usePathname() || '/'
  const search = useSearchParams()
  return (
    <>
      {cols.map((c) => (
        <nav key={c.title} aria-label={c.title}>
          {/* Same height as the logo, so headings line up with the brand name beside them. */}
          <h2 className="display flex h-8 items-center text-lg">{c.title}</h2>
          <ul className="mt-2 grid text-[0.95rem] text-paper/75">
            {c.links.map((l) =>
              isCurrent(l.href, pathname, search, l.section) ? (
                <li key={l.href}>
                  {/* The dot hangs in the margin, so the text stays aligned with the other links. */}
                  <span aria-current="page" className="relative flex min-h-11 items-center font-semibold text-paper md:min-h-9">
                    <span className="absolute -left-3.5 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full bg-citron" aria-hidden />
                    {l.label}
                  </span>
                </li>
              ) : (
                <li key={l.href}>
                  {/* Full 44px row: comfortable to tap on phones. */}
                  <Link href={l.href} className="flex min-h-11 items-center transition-colors hover:text-paper md:min-h-9">
                    {l.label}
                  </Link>
                </li>
              ),
            )}
          </ul>
        </nav>
      ))}
    </>
  )
}

/** Glides back to the top of the page. */
export function BackToTop({ label }: { label: string }) {
  return (
    <button
      type="button"
      onClick={() =>
        window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
      }
      className="group -ml-3 inline-flex min-h-11 cursor-pointer items-center gap-2 self-start rounded-[14px] px-3 text-paper/75 transition-colors hover:bg-white/[0.06] hover:text-paper md:-mr-3 md:ml-0 md:self-auto"
    >
      {label}
      <Arrow dir="up" className="h-4 w-4 transition-transform duration-200 group-hover:-translate-y-0.5" />
    </button>
  )
}

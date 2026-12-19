'use client'

import { useLayoutEffect, useRef } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

const KEY = 'studio-menu-left'

/**
 * On a phone, the next page arrives with its menu already shut, so a tap in the
 * menu made it vanish. Note the tap, and slide the new page's copy away instead.
 */
function useMenuSlidesAway(ref: React.RefObject<HTMLDivElement | null>) {
  useLayoutEffect(() => {
    const nav = ref.current?.closest<HTMLElement>('.nav')
    if (!nav || !window.matchMedia('(max-width: 768px)').matches) return
    const left = Number(sessionStorage.getItem(KEY))
    sessionStorage.removeItem(KEY)
    if (left && Date.now() - left < 15000 && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      // Same exit as closing the menu by hand: a short drift and a fade, as one group.
      nav.animate(
        [
          { opacity: 1, transform: 'none', visibility: 'visible' },
          { opacity: 0, transform: 'translate3d(-28px, 0, 0)', visibility: 'visible' },
        ],
        { duration: 200, easing: 'cubic-bezier(0.4, 0, 1, 1)' },
      )
    }
    const tapped = (e: MouseEvent) => {
      const link = (e.target as Element).closest('a[href]')
      if (link && !link.getAttribute('target')) sessionStorage.setItem(KEY, String(Date.now()))
    }
    nav.addEventListener('click', tapped)
    return () => nav.removeEventListener('click', tapped)
  }, [ref])
}

/** "Home", "Edit my site" and "View my site" at the top of the Studio sidebar. */
export function NavHome() {
  const home = usePathname() === '/admin'
  const ref = useRef<HTMLDivElement>(null)
  useMenuSlidesAway(ref)
  return (
    <div className="st-navtop" ref={ref}>
      <Link href="/admin" aria-current={home ? 'page' : undefined}>
        <svg viewBox="0 0 16 16" aria-hidden>
          <path d="M8 1.6 1.5 7v7.4h4.4V10h4.2v4.4h4.4V7z" />
        </svg>
        Home
      </Link>
      <Link href="/admin/edit-site">
        <svg viewBox="0 0 16 16" aria-hidden>
          <path d="M11.6 1.6 14.4 4.4 6 12.8l-3.6.8.8-3.6zM2 14.4h12V16H2z" />
        </svg>
        Edit my site
      </Link>
      <a href="/" target="_blank" rel="noreferrer">
        <svg viewBox="0 0 16 16" aria-hidden>
          <path d="M9 2h5v5h-1.6V4.7L7.6 9.5 6.5 8.4l4.8-4.8H9zM3 3h4v1.6H4v7.4h7.4V9H13v4.6H2.4V3z" />
        </svg>
        View my site
      </a>
    </div>
  )
}

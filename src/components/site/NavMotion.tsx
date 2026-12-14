'use client'

import { useEffect, useLayoutEffect, useRef } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'

const KEY = 'scroll-positions'
const readPositions = (): Record<string, number> => {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) || '{}')
  } catch {
    return {}
  }
}

/**
 * Navigation motion, site-wide. Nothing jumps, nothing blinks:
 *  - Same-page #section links glide to the section.
 *  - Links that change the page or its filters and carry a #section load
 *    without scrolling, then glide to the section.
 *  - Back/forward: we restore the scroll position ourselves *before the new
 *    page is painted* (layout effect), so you never see the old position, a
 *    slide, a fade or replayed scroll animations.
 *  - New pages start at the top, also set before paint.
 *  - A link to the page you're on glides to its top; a filter change with no
 *    section keeps your place and then glides to the top.
 * With reduced motion, glides become instant.
 */
/** Call before navigating from code (not a link), so it isn't mistaken for back/forward. */
export const markNavigation = () => window.dispatchEvent(new Event('nav:intent'))

export function NavMotion() {
  const pathname = usePathname()
  const search = useSearchParams()
  const router = useRouter()
  const url = `${pathname}?${search.toString()}`
  const prevPath = useRef(pathname)
  const first = useRef(true)
  const pendingHash = useRef<string | null>(null)
  // Set when a click (or map pin) starts a navigation to a different URL; consumed by that navigation.
  // Any URL change without one pending is back/forward.
  const intended = useRef(false)

  const reduce = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const glideTo = (hash: string) => {
    if (hash === '#top') {
      window.scrollTo({ top: 0, behavior: reduce() ? 'auto' : 'smooth' })
      return
    }
    const el = document.getElementById(decodeURIComponent(hash.replace(/^#/, '')))
    if (el) el.scrollIntoView({ behavior: reduce() ? 'auto' : 'smooth', block: 'start' })
  }

  // We own scroll restoration, so the browser never applies its own (late) jump.
  useEffect(() => {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
  }, [])

  // Remember where each page was scrolled to.
  useEffect(() => {
    let t = 0
    const save = () => {
      window.clearTimeout(t)
      t = window.setTimeout(() => {
        const all = readPositions()
        all[url] = window.scrollY
        try {
          sessionStorage.setItem(KEY, JSON.stringify(all))
        } catch {
          /* storage full or blocked: restoration falls back to the top */
        }
      }, 80)
    }
    window.addEventListener('scroll', save, { passive: true })
    return () => {
      window.removeEventListener('scroll', save)
      window.clearTimeout(t)
    }
  }, [url])

  // Intercept clicks on links that carry a #section; flag back/forward.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null
      if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return
      const target = new URL(a.href, location.href)
      if (target.origin !== location.origin || target.pathname.startsWith('/admin') || target.pathname.startsWith('/api')) return
      const samePage = target.pathname === location.pathname && target.search === location.search
      if (!samePage) {
        intended.current = true
        // Note where you are now: a scroll made just before the click must not be lost.
        const all = readPositions()
        all[`${location.pathname}?${location.search.slice(1)}`] = window.scrollY
        try {
          sessionStorage.setItem(KEY, JSON.stringify(all))
        } catch {
          /* see below */
        }
      }
      if (!target.hash) {
        // A link to the page you're already on: glide back to its top instead of a hard reset.
        if (samePage) {
          e.preventDefault()
          e.stopPropagation()
          window.scrollTo({ top: 0, behavior: reduce() ? 'auto' : 'smooth' })
          return
        }
        // Same page, different filters, no section given: keep your place, then glide to the top.
        if (target.pathname === location.pathname) {
          e.preventDefault()
          e.stopPropagation()
          pendingHash.current = '#top'
          router.push(target.pathname + target.search, { scroll: false })
        }
        return
      }
      e.preventDefault()
      e.stopPropagation()
      if (target.pathname === location.pathname && target.search === location.search) {
        glideTo(target.hash)
        history.replaceState(history.state, '', target.hash)
        return
      }
      pendingHash.current = target.hash
      router.push(target.pathname + target.search + target.hash, { scroll: false })
    }
    const onIntent = () => {
      intended.current = true
    }
    window.addEventListener('nav:intent', onIntent)
    document.addEventListener('click', onClick, true)
    return () => {
      document.removeEventListener('click', onClick, true)
      window.removeEventListener('nav:intent', onIntent)
    }
  }, [router])

  // Runs after the new page is in the DOM but before it is painted.
  useLayoutEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    const pathChanged = prevPath.current !== pathname
    prevPath.current = pathname
    const instant = { behavior: 'instant' as ScrollBehavior }

    // Back/forward = a URL change that no link click asked for. (The popstate event
    // can't be used: it reaches us after Next.js has already re-rendered, and a late
    // flag from it would turn the *next* click into a fake "back" — no glide.)
    const isHistory = !intended.current
    intended.current = false
    if (isHistory) {
      pendingHash.current = null
      window.scrollTo({ top: readPositions()[url] ?? 0, ...instant })
      return
    }
    const hash = pendingHash.current
    pendingHash.current = null
    if (pathChanged) window.scrollTo({ top: 0, ...instant })
    // Let the new section lay out, then glide to it.
    if (hash) window.setTimeout(() => glideTo(hash), pathChanged ? 120 : 40)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url])

  return null
}

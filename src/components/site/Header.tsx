'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Arrow, Logo, SocialIcons, type SocialLink } from './Brand'
import { ThemeToggle } from './ThemeToggle'
import { EditButton } from './EditButton'

const nav = [
  { href: '/', label: 'Home' },
  { href: '/journal', label: 'Journals' },
  { href: '/trips', label: 'Trips' },
  { href: '/destinations', label: 'Destinations' },
  { href: '/about', label: 'About' },
  { href: '/work-with-me', label: 'Work with me' },
]

// Pages that open on a full-bleed photo and want a transparent header.
const overHero = (p: string) => p === '/' || p === '/journal' || p === '/trips' || p === '/destinations' || p === '/about' || p === '/work-with-me' || /^\/(trips|journal|destinations)\/[^/]+$/.test(p)

export function Header({ siteName, socials = [] }: { siteName: string; socials?: SocialLink[] }) {
  const pathname = usePathname() || '/'
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 32)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Close the phone menu when the page changes (adjusted during render, not in an effect).
  const [menuPath, setMenuPath] = useState(pathname)
  if (menuPath !== pathname) {
    setMenuPath(pathname)
    setOpen(false)
  }
  useEffect(() => {
    if (!open) return
    document.body.style.overflow = 'hidden'
    // Close on Escape, and when the window grows to desktop width (the sheet is hidden there
    // but would otherwise leave the page unable to scroll).
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    const mq = window.matchMedia('(min-width: 1280px)')
    const onMq = () => mq.matches && setOpen(false)
    window.addEventListener('keydown', onKey)
    mq.addEventListener('change', onMq)
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', onKey)
      mq.removeEventListener('change', onMq)
    }
  }, [open])

  if (pathname.startsWith('/admin')) return null

  const clear = overHero(pathname) && !scrolled && !open
  const text = clear ? 'text-cream' : 'text-ink'

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-[background-color,box-shadow,color] duration-200 ${
          clear ? 'bg-transparent' : 'bg-paper/95 shadow-[0_1px_0_var(--color-edge)] backdrop-blur'
        } ${text}`}
      >
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-4 md:px-8 lg:px-12 xl:px-[120px]">
          {/* One centre line for the whole header, through the letters: the name's capitals line up
              with the menu links and the round icons; the mountain (its base on the name's
              baseline) and sun rise above it like tall letters. The lockup centres on the mark, so
              it's lifted by the gap between the mark's centre and the capitals' centre (0.36rem). */}
          <Link href="/" className={`-ml-1 flex items-center rounded-xl px-1 py-1 ${clear ? '' : '[&_svg]:text-moss'}`} aria-label={`${siteName} — home`}>
            <Logo name={siteName} className="-translate-y-[0.36rem]" markClassName="h-7 w-auto transition-colors duration-200" />
          </Link>

          <nav aria-label="Main" className="hidden items-center gap-1 xl:flex">
            {nav.map((n) => {
              const active = n.href === '/' ? pathname === '/' : pathname.startsWith(n.href)
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  aria-current={active ? 'page' : undefined}
                  className={`rounded-xl px-3 py-2 text-[0.95rem] font-medium transition-colors ${
                    clear ? 'hover:bg-white/10' : 'hover:bg-stone'
                  } ${active ? 'underline decoration-ember decoration-2 underline-offset-[6px]' : ''}`}
                >
                  {n.label}
                </Link>
              )
            })}
            <EditButton className={`ml-1 ${clear ? 'hover:bg-white/10' : 'hover:bg-stone'}`} />
            <ThemeToggle className={clear ? 'hover:bg-white/10' : 'hover:bg-stone'} />
            <Link href="/trips" className={`btn ml-2 ${clear ? 'btn-light' : 'btn-primary'}`}>
              Join a trip
            </Link>
          </nav>

          <div className="-mr-2 flex items-center gap-1 xl:hidden">
          <ThemeToggle />
          <button
            type="button"
            className="grid h-11 w-11 place-items-center rounded-xl"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((o) => !o)}
          >
            {/* Three lines that fold into an ✕ (and back), instead of swapping icons. */}
            <span className="burger" data-open={open} aria-hidden>
              <span />
              <span />
              <span />
            </span>
          </button>
          </div>
        </div>
      </header>

      {/* Mobile sheet: big tap targets, primary action in the thumb zone. Stays mounted so it
          can animate both ways; `inert` keeps it out of reach (keyboard, screen readers) when shut. */}
      <div
        id="mobile-menu"
        data-open={open}
        inert={!open}
        className="menu-sheet fixed inset-0 z-40 flex flex-col bg-paper px-6 pb-8 pt-24 xl:hidden"
      >
        <nav aria-label="Mobile" className="flex flex-col">
          {nav.map((n, i) => {
            const active = n.href === '/' ? pathname === '/' : pathname.startsWith(n.href)
            return (
              <Link
                key={n.href}
                href={n.href}
                aria-current={active ? 'page' : undefined}
                className="menu-item menu-link display flex items-center justify-between py-4 text-3xl"
                style={{ '--i': i } as React.CSSProperties}
              >
                <span className={active ? 'menu-here' : undefined}>{n.label}</span>
                <Arrow dir="up-right" className="h-6 w-6 text-earth" />
              </Link>
            )
          })}
        </nav>
        <div className="menu-item mt-auto" style={{ '--i': nav.length + 1 } as React.CSSProperties}>
          <EditButton variant="row" />
          <SocialIcons links={socials} className="mb-6 -ml-2" itemClassName="text-olive hover:bg-stone" />
          <p className="hand mb-3 -rotate-2 text-3xl text-violet-ink">where to next?</p>
          <Link href="/trips" className="btn btn-primary w-full text-base">
            See upcoming trips
          </Link>
        </div>
      </div>
    </>
  )
}

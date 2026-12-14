'use client'

import { useNav, usePreferences, useTheme } from '@payloadcms/ui'
import { usePathname, useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'

/** Top-right of every Studio screen: command search (⌘K) and light / dark. */
export function HeaderActions() {
  const { theme, setTheme } = useTheme()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [picked, setPicked] = useState(0)
  const dialog = useRef<HTMLDialogElement>(null)
  const pathname = usePathname()
  const { setNavOpen } = useNav()
  const { getPreference, setPreference } = usePreferences()
  // Payload hides the sidebar below 1440px and forgets the choice there. Keep it
  // open on laptops, and remember when the owner closes it.
  useEffect(() => {
    const remember = (e: MouseEvent) => {
      const toggler = (e.target as HTMLElement).closest?.('.nav-toggler')
      if (!toggler || !window.matchMedia('(min-width: 1025px) and (max-width: 1440px)').matches) return
      void setPreference('nav', { open: !toggler.classList.contains('nav-toggler--is-open') }, true)
    }
    document.addEventListener('click', remember, true)
    return () => document.removeEventListener('click', remember, true)
  }, [setPreference])
  useEffect(() => {
    if (!window.matchMedia('(min-width: 1025px) and (max-width: 1440px)').matches) return
    let current = true
    void getPreference<{ open?: boolean }>('nav').then((pref) => current && setNavOpen(pref?.open ?? true))
    return () => {
      current = false
    }
  }, [pathname, getPreference, setNavOpen])
  const flip = useCallback(() => setTheme(theme === 'dark' ? 'light' : 'dark'), [theme, setTheme])

  const go = (href: string) => () => router.push(href)
  const commands: [string, () => void][] = [
    ['Home', go('/admin')],
    ['Edit my site', go('/admin/edit-site')],
    ['New story', go('/admin/collections/posts/create')],
    ['New trip', go('/admin/collections/trips/create')],
    ['Upload a photo', go('/admin/collections/media/create')],
    ['Stories', go('/admin/collections/posts')],
    ['Trips', go('/admin/collections/trips')],
    ['Places', go('/admin/collections/destinations')],
    ['Photos', go('/admin/collections/media')],
    ['Messages', go('/admin/collections/inquiries')],
    ['Bookings', go('/admin/collections/bookings')],
    ['Subscribers', go('/admin/collections/subscribers')],
    ['Edit page text', go('/admin/globals/copy')],
    ['Site settings', go('/admin/globals/settings')],
    ['View my site', () => window.open('/', '_blank', 'noreferrer')],
    ['Switch light / dark', flip],
  ]
  const found = commands.filter(([n]) => n.toLowerCase().includes(query.trim().toLowerCase()))

  const show = useCallback(() => {
    setQuery('')
    setPicked(0)
    setOpen(true)
  }, [])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        // Inside the text editor ⌘K means "add a link"; leave it alone there.
        if ((e.target as HTMLElement)?.isContentEditable) return
        e.preventDefault()
        show()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [show])
  useEffect(() => {
    if (open) dialog.current?.showModal()
    else dialog.current?.close()
  }, [open])

  const run = (i: number) => {
    const cmd = found[i]
    if (!cmd) return
    setOpen(false)
    cmd[1]()
  }

  return (
    <div className="st-top">
      <button type="button" className="st-btn st-search" onClick={show}>
        Search <kbd>⌘K</kbd>
      </button>
      <button type="button" className="st-btn st-icon" onClick={flip} aria-label={theme === 'dark' ? 'Switch to light' : 'Switch to dark'}>
        {theme === 'dark' ? (
          <svg viewBox="0 0 16 16" aria-hidden>
            <circle cx="8" cy="8" r="3.4" />
            <path d="M7.3 0h1.4v2.6H7.3zm0 13.4h1.4V16H7.3zM0 7.3h2.6v1.4H0zm13.4 0H16v1.4h-2.6zM2 3l1-1 1.9 1.9-1 1zm9.1 9.1 1-1L14 13l-1 1zM13 2l1 1-1.9 1.9-1-1zM3.9 11.1l1 1L3 14l-1-1z" />
          </svg>
        ) : (
          <svg viewBox="0 0 16 16" aria-hidden>
            <path d="M6.2 1.3a6.8 6.8 0 1 0 8.5 8.5A5.6 5.6 0 0 1 6.2 1.3z" />
          </svg>
        )}
      </button>
      <dialog ref={dialog} className="st-cmd" onClose={() => setOpen(false)} onClick={(e) => e.target === dialog.current && setOpen(false)} aria-label="Search and commands">
        <div>
          <input
            autoFocus
            value={query}
            placeholder="Type a command…"
            aria-label="Command"
            onChange={(e) => {
              setQuery(e.target.value)
              setPicked(0)
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                e.preventDefault()
                setPicked((p) => (p + (e.key === 'ArrowDown' ? 1 : -1) + found.length) % Math.max(1, found.length))
              }
              if (e.key === 'Enter') {
                e.preventDefault()
                run(picked)
              }
            }}
          />
          <ul>
            {found.map(([n], i) => (
              <li key={n}>
                <button type="button" aria-current={i === picked} onClick={() => run(i)} onMouseEnter={() => setPicked(i)}>
                  {n}
                </button>
              </li>
            ))}
            {!found.length && <li className="st-empty">Nothing matches “{query}”.</li>}
          </ul>
        </div>
      </dialog>
    </div>
  )
}

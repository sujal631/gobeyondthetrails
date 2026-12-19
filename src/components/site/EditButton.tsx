'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'

/**
 * "Edit this page" for the signed-in owner only, as an icon button in the header
 * (beside the theme toggle), so it never floats over the page's own buttons.
 * The editor leaves a mark in this browser; ordinary visitors have none, so for
 * them nothing is requested and nothing is shown.
 */
export function EditButton({ className = '', variant = 'icon' }: { className?: string; variant?: 'icon' | 'row' }) {
  const path = usePathname()
  const [owner, setOwner] = useState(false)

  useEffect(() => {
    let mark: string | null = null
    try {
      mark = localStorage.getItem('studio-owner')
    } catch {}
    if (mark !== '1' || window.self !== window.top) return
    fetch('/api/users/me', { credentials: 'include' })
      .then((r) => r.json())
      .then((r) => setOwner(Boolean(r?.user)))
      .catch(() => {})
  }, [])

  if (!owner) return null
  const href = `/admin/edit-site?page=${encodeURIComponent(path)}`
  // In the phone menu: a full-width row, so the header keeps room for the name.
  if (variant === 'row')
    return (
      <a href={href} className={`btn btn-light mb-6 w-full justify-between text-base ${className}`}>
        Edit this page
        <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4Z" />
          <path d="m13.5 6.5 4 4" />
        </svg>
      </a>
    )
  return (
    // A full page load on purpose: the editor belongs to the admin, not the site.
    <a
      href={href}
      title="Edit this page"
      className={`relative grid h-11 w-11 place-items-center rounded-xl transition-colors print:hidden ${className}`}
    >
      <span className="sr-only">Edit this page</span>
      <svg viewBox="0 0 24 24" className="h-[21px] w-[21px]" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4Z" />
        <path d="m13.5 6.5 4 4" />
      </svg>
      {/* A small ember dot: this button is yours, visitors never see it. */}
      <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-ember" aria-hidden />
    </a>
  )
}

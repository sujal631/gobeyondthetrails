'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Pencil } from 'lucide-react'

/**
 * "Edit this page" on the public site, for the signed-in owner only. The editor
 * leaves a mark in this browser; ordinary visitors have none, so for them nothing
 * is requested and nothing is shown.
 */
export function EditButton() {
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
  return (
    // A full page load on purpose: the editor belongs to the admin, not the site.
    <a href={`/admin/edit-site?page=${encodeURIComponent(path)}`} className="btn btn-primary fixed bottom-4 left-4 z-50 shadow-lg print:hidden">
      <Pencil className="h-4 w-4" aria-hidden /> Edit this page
    </a>
  )
}

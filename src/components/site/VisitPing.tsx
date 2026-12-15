'use client'

import { useEffect } from 'react'
import { visitDay } from '@/lib/visits'

/**
 * Counts a visitor once a day. The only thing kept in their browser is the date
 * of their last visit (sent on as "so many days ago"); no cookie, no identifier.
 */
export function VisitPing() {
  useEffect(() => {
    // Not the editor's preview, not automated browsers, not the owner.
    if (window.self !== window.top || navigator.webdriver) return
    try {
      if (localStorage.getItem('studio-owner') === '1') return
      const today = visitDay()
      const last = localStorage.getItem('gbt-visit')
      if (last === today) return
      localStorage.setItem('gbt-visit', today)
      const gap = last ? Math.round((Date.parse(today) - Date.parse(last)) / 864e5) : undefined
      fetch('/api/visit', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ first: !last, gap }) }).catch(() => {})
    } catch {
      // Storage blocked: we can't tell a new visitor from an old one, so don't guess.
    }
  }, [])
  return null
}

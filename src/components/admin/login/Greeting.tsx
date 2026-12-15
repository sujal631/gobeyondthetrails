'use client'

import { useEffect, useState } from 'react'

/**
 * "good morning", by the clock of whoever is signing in (the server doesn't know
 * it). The line keeps its height and the words fade in, so nothing moves.
 */
export function Greeting({ className }: { className: string }) {
  const [hello, setHello] = useState('')
  useEffect(() => {
    const h = new Date().getHours()
    const next = h < 5 ? 'still up? the trail is quiet' : h < 12 ? 'good morning, the trail is waiting' : h < 18 ? 'good afternoon, back from a walk?' : 'good evening, tell today’s story'
    const t = window.setTimeout(() => setHello(next), 0)
    return () => window.clearTimeout(t)
  }, [])
  return (
    <p className={`gb-greet ${className}`} data-on={hello ? '' : undefined}>
      {hello || ' '}
    </p>
  )
}

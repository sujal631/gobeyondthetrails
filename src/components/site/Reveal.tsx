'use client'

import { useEffect } from 'react'

/**
 * Adds a gentle entrance to elements with the `reveal` class.
 * Without JS (or with reduced motion) everything is simply visible.
 */
export function RevealBoot() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const root = document.documentElement
    root.classList.add('reveal-ready')
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            const el = e.target as HTMLElement
            el.classList.add('is-in')
            io.unobserve(el)
            const done = (t: TransitionEvent) => {
              if (t.target !== el || t.propertyName !== 'transform') return
              el.classList.add('is-done')
              el.removeEventListener('transitionend', done)
            }
            el.addEventListener('transitionend', done)
          }
        }
      },
      { rootMargin: '0px 0px -8% 0px' },
    )
    // Flags and walking prints loop for ever; only let them run where they can be seen.
    const away = new IntersectionObserver((entries) => entries.forEach((e) => e.target.classList.toggle('is-away', !e.isIntersecting)), { rootMargin: '120px' })
    const observeAll = () => {
      document.querySelectorAll('.reveal:not(.is-in), .reveal-trigger:not(.is-in)').forEach((el) => io.observe(el))
      document.querySelectorAll('.lungta, .walk-cue').forEach((el) => away.observe(el))
    }
    observeAll()
    const mo = new MutationObserver(observeAll)
    mo.observe(document.body, { childList: true, subtree: true })
    return () => {
      io.disconnect()
      away.disconnect()
      mo.disconnect()
    }
  }, [])
  return null
}

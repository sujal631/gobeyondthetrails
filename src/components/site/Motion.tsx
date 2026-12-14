'use client'

import { useEffect, useRef, useState } from 'react'

/**
 * Text that lights up word by word as you scroll through it (scroll-driven,
 * see `.sw` in styles.css). Readable as normal text without support for
 * scroll-driven animations, with reduced motion, or without JavaScript.
 */
export function ScrollWords({ text, className = '' }: { text: string; className?: string }) {
  const words = text.split(/\s+/).filter(Boolean)
  const from = 22 // % of the section's pass through the screen where the first word lights
  const span = 34 // % over which the whole sentence lights
  return (
    <p className={className}>
      {words.map((w, i) => {
        const s = from + (span * i) / words.length
        return (
          <span key={i}>
            <span className="sw" style={{ '--s': `${s.toFixed(2)}%`, '--e': `${(s + 6).toFixed(2)}%` } as React.CSSProperties}>
              {w}
            </span>{' '}
          </span>
        )
      })}
    </p>
  )
}

/**
 * Counts the number inside a stat ("5,416 m", "12 treks") up from zero when it
 * scrolls into view. Text without a number is shown as is.
 */
export function CountUp({ value, className = '' }: { value: string; className?: string }) {
  const m = value.match(/^(\D*?)(\d[\d,]*(?:\.\d+)?)(.*)$/)
  const ref = useRef<HTMLSpanElement>(null)
  const [shown, setShown] = useState(value)

  useEffect(() => {
    const el = ref.current
    if (!m || !el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const [, pre, num, post] = m
    const target = Number(num.replace(/,/g, ''))
    const decimals = num.includes('.') ? num.split('.')[1].length : 0
    const fmt = (n: number) =>
      pre + n.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals, useGrouping: num.includes(',') }) + post
    setShown(fmt(0))
    let raf = 0
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        io.disconnect()
        const t0 = performance.now()
        const dur = 1600
        const tick = (t: number) => {
          const p = Math.min(1, (t - t0) / dur)
          const eased = 1 - Math.pow(2, -10 * p) // ease-out expo
          setShown(fmt(p >= 1 ? target : target * eased))
          if (p < 1) raf = requestAnimationFrame(tick)
        }
        raf = requestAnimationFrame(tick)
      },
      { threshold: 0.6 },
    )
    io.observe(el)
    return () => {
      io.disconnect()
      cancelAnimationFrame(raf)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])

  return (
    <span ref={ref} className={className}>
      <span aria-hidden className="tabular-nums">
        {shown}
      </span>
      <span className="sr-only">{value}</span>
    </span>
  )
}

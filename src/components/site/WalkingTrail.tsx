'use client'

import { useEffect, useRef } from 'react'
import { FootprintLine, HikerFigure, poseLegs } from './Footprints'

/** An unhurried walking pace: seconds per footstep, and between prints (drawing units). */
const STEP_SECONDS = 0.42
const STRIDE = 34
/** Seconds taken to set off and to come to a stop. */
const RAMP = 0.8

/**
 * A hiker walks the trail once when it comes into view. One distance drives
 * everything: where he is, how his legs are posed and which prints show, so
 * each print appears as that foot lands. He stops at `stopAt` (fraction of the
 * trail) minus `stopBeforePx`, e.g. just before a step's tile. Reduced motion:
 * he stands at the end of a fully drawn trail.
 */
export function WalkingTrail({ width, className = '', stopAt = 1, stopBeforePx = 44 }: { width: number; className?: string; stopAt?: number; stopBeforePx?: number }) {
  const root = useRef<HTMLDivElement>(null)
  const hiker = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const box = root.current
    const man = hiker.current
    if (!box || !man) return
    const prints = Array.from(box.querySelectorAll<SVGGElement>('.fp-step'))
    const HIKER = 44 // px; feet sit near his middle
    const start = -8

    // Where each print really is on screen, whatever size the drawing is shown at.
    const measure = () => {
      const left = box.getBoundingClientRect().left
      const xs = prints.map((p) => {
        const r = p.getBoundingClientRect()
        return r.left - left + r.width / 2
      })
      return { xs, stride: xs.length > 1 ? xs[1] - xs[0] : STRIDE, end: Math.max(0, box.clientWidth * stopAt - stopBeforePx) }
    }
    const place = (left: number, m: ReturnType<typeof measure>, walking: boolean) => {
      man.style.transform = `translate3d(${left}px, 0, 0)`
      const feet = left + HIKER / 2
      prints.forEach((p, i) => p.classList.toggle('shown', m.xs[i] <= feet))
      poseLegs(man, walking ? (feet - m.xs[0]) / m.stride : null)
    }

    let m = measure()
    let done = false
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      place(m.end, m, false)
      return
    }
    place(start, m, false)

    let raf = 0
    const walk = () => {
      m = measure()
      const speed = m.stride / STEP_SECONDS
      const distance = m.end - start
      // Ease in, hold a steady pace, ease out.
      const total = distance / speed + RAMP
      const at = (t: number) => {
        if (t < RAMP) return (speed * t * t) / (2 * RAMP)
        if (t > total - RAMP) return distance - (speed * (total - t) ** 2) / (2 * RAMP)
        return speed * (t - RAMP / 2)
      }
      const t0 = performance.now()
      const tick = (now: number) => {
        const t = Math.min(total, (now - t0) / 1000)
        done = t >= total
        place(start + at(t), m, !done)
        if (!done) raf = requestAnimationFrame(tick)
      }
      raf = requestAnimationFrame(tick)
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        io.disconnect()
        walk()
      },
      { threshold: 0.6 },
    )
    io.observe(box)
    const resize = new ResizeObserver(() => {
      m = measure()
      if (done) place(m.end, m, false)
    })
    resize.observe(box)
    return () => {
      io.disconnect()
      resize.disconnect()
      cancelAnimationFrame(raf)
    }
  }, [stopAt, stopBeforePx])

  return (
    <div ref={root} className={`walk-once relative ${className}`} aria-hidden>
      <FootprintLine width={width} step={STRIDE} height={36} className="block h-9 w-full" />
      <div ref={hiker} className="absolute bottom-[14px] left-0 h-11 w-11 will-change-transform">
        <svg viewBox="0 0 32 32" className="h-full w-full" fill="currentColor">
          <HikerFigure />
        </svg>
      </div>
    </div>
  )
}

'use client'

import { Children, useCallback, useEffect, useRef, useState } from 'react'
import { BootPrint, HikerFigure, poseLegs, trailPrints, type Print } from './Footprints'

/* ------------------------------------------------------------------ */
/* Footprint trail: the hiker is where you are. He faces the way the   */
/* row moves and walks only while it moves; each print appears as he   */
/* steps on it and fades behind him. A faint dotted guide shows the    */
/* path (and that the trail can be clicked and dragged).               */

const TRAIL_H = 36
const TRAIL_STEP = 28 // px between prints
/** His pace in prints per second: never faster than TOP, however far the row jumps. */
const TOP_PACE = 6.5
const SETTLING_PACE = 1.5

function FootTrail({ width, prints }: { width: number; prints: Print[] }) {
  if (!width) return <div style={{ height: TRAIL_H }} />
  return (
    <svg width={width} height={TRAIL_H} viewBox={`0 0 ${width} ${TRAIL_H}`} className="block overflow-visible" aria-hidden>
      {/* A faint dotted guide of where the path runs (not footprints): shows the trail is there to use. */}
      <path
        d={`M${prints.map((p) => `${p.cx.toFixed(1)} ${p.cy.toFixed(1)}`).join(' L')}`}
        className="trail-guide"
        fill="none"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeDasharray="0.5 7"
      />
      <g data-prints>
        {prints.map((p, i) => (
          <g key={i} className="fp" transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${p.a.toFixed(1)})`}>
            {/* Inner group turns 180° when he walks back, so the prints point his way. */}
            <g className="fp-foot">
              <BootPrint />
            </g>
          </g>
        ))}
      </g>
      <g data-marker>
        <g data-face className="rail-face">
          {/* Feet land on the trail line. */}
          <g transform="translate(-17 -28) scale(1.06)" className="rail-hiker text-moss" fill="currentColor">
            <HikerFigure />
          </g>
        </g>
      </g>
    </svg>
  )
}

/* ------------------------------------------------------------------ */

/**
 * Horizontal scroller aligned to the page grid. Cards slide in once and
 * settle (an inner layer moves, so the scroll snap points never shift). The
 * footprint trail below is both the progress and the control: a hiker walks
 * it as the row moves; click, drag or use the arrow keys on it to move the row.
 */
export function Rail({ children, label }: { children: React.ReactNode; label: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const trailRef = useRef<HTMLDivElement>(null)
  // One card never scrolls, so its trail is never drawn (no empty band under the row).
  // With more, start by assuming it scrolls; the first measurement settles it.
  const [ends, setEnds] = useState({ start: true, end: false, scrollable: Children.count(children) > 1 })
  const [trailW, setTrailW] = useState(0)
  const [prints, setPrints] = useState<Print[]>([])
  const lastAt = useRef<number | null>(null)
  /** Where he is and where he is heading, counted in prints. */
  const pos = useRef(0)
  const goal = useRef(0)
  const walking = useRef(0)
  const dragging = useRef(false)

  /**
   * Walk the hiker towards where the row now is, at his own steady pace, and
   * draw him there. Moved directly (no React render per frame).
   */
  const stride = useCallback((progress: number) => {
    const draw = (walkingNow: boolean) => {
      const svg = trailRef.current?.querySelector('svg')
      const ps = svg?.querySelectorAll<SVGGElement>('[data-prints] > g')
      if (!svg || !ps?.length) return
      const u = Math.min(ps.length - 1, Math.max(0, pos.current))
      const at = lastAt.current === null || goal.current >= pos.current ? Math.floor(u + 0.001) : Math.ceil(u - 0.001)
      // Reduced motion: a static walked trail. Otherwise: a print appears only as he
      // steps on it, then fades behind him (nothing is shown ahead of him).
      ps.forEach((p, i) => p.classList.toggle('walked', i <= at))
      if (lastAt.current !== null && lastAt.current !== at) {
        const step = at > lastAt.current ? 1 : -1
        for (let i = lastAt.current + step; step > 0 ? i <= at : i >= at; i += step) {
          const fp = ps[i]
          fp.classList.remove('stepped')
          void fp.getBoundingClientRect() // restart the fade if he walks it again
          fp.classList.add('stepped')
        }
      }
      lastAt.current = at
      // Between two prints he is part of the way from one to the next.
      const point = (i: number) => ps[i].getAttribute('transform')!.match(/translate\(([-\d.]+) ([-\d.]+)\)/)!.slice(1).map(Number)
      const from = Math.floor(u)
      const [ax, ay] = point(from)
      const [bx, by] = point(Math.min(ps.length - 1, from + 1))
      svg.querySelector('[data-marker]')?.setAttribute('transform', `translate(${ax + (bx - ax) * (u - from)} ${ay + (by - ay) * (u - from)})`)
      poseLegs(svg, walkingNow ? u : null)
    }

    const count = trailRef.current?.querySelectorAll('[data-prints] > g').length ?? 0
    if (!count) return
    goal.current = progress * (count - 1)
    // Dragging him, or motion turned off: he is simply there.
    if (dragging.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      pos.current = goal.current
      draw(false)
      return
    }
    if (walking.current) return
    if (Math.abs(goal.current - pos.current) < 0.01) return draw(false)
    let last = performance.now()
    let speed = 0
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const left = goal.current - pos.current
      // Set off gently, hold the top pace, slow down as he arrives.
      const wanted = Math.min(TOP_PACE, Math.max(SETTLING_PACE, Math.abs(left) * 1.6))
      speed += (wanted - speed) * Math.min(1, dt * 5)
      const move = Math.sign(left) * Math.min(Math.abs(left), speed * dt)
      pos.current += move
      const svg = trailRef.current?.querySelector('svg')
      // Face the way he is going.
      if (move) {
        svg?.querySelector('[data-face]')?.setAttribute('transform', move < 0 ? 'scale(-1 1)' : '')
        svg?.classList.toggle('walking-left', move < 0)
      }
      const arrived = Math.abs(goal.current - pos.current) < 0.01
      draw(!arrived)
      walking.current = arrived ? 0 : requestAnimationFrame(tick)
    }
    walking.current = requestAnimationFrame(tick)
  }, [])

  const update = useCallback(() => {
    const el = ref.current
    if (!el) return
    const max = el.scrollWidth - el.clientWidth
    const x = el.scrollLeft
    const next = { start: x <= 4, end: x >= max - 4, scrollable: max > 4 }
    setEnds((cur) => (cur.start === next.start && cur.end === next.end && cur.scrollable === next.scrollable ? cur : next))

    const progress = max > 0 ? Math.min(1, Math.max(0, x / max)) : 0
    trailRef.current?.setAttribute('aria-valuenow', String(Math.round(progress * 100)))
    stride(progress)
  }, [stride])

  useEffect(() => {
    const el = ref.current
    const tr = trailRef.current
    if (!el) return
    el.scrollLeft = 0
    let raf = 0
    const schedule = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(update)
    }
    const ro = new ResizeObserver(() => {
      const w = tr?.clientWidth ?? 0
      setTrailW(w)
      setPrints(trailPrints(w, TRAIL_H, { step: TRAIL_STEP }))
      schedule()
    })
    ro.observe(el)
    if (tr) ro.observe(tr)
    el.addEventListener('scroll', schedule, { passive: true })
    // The entrance animation briefly changes the scroll width; re-check when it ends.
    el.addEventListener('transitionend', schedule)
    return () => {
      ro.disconnect()
      el.removeEventListener('scroll', schedule)
      el.removeEventListener('transitionend', schedule)
      cancelAnimationFrame(raf)
    }
  }, [update])
  useEffect(
    () => () => {
      cancelAnimationFrame(walking.current)
      walking.current = 0
    },
    [],
  )

  // Re-paint the trail after new prints are rendered.
  useEffect(() => {
    update()
  }, [prints, update])

  const go = (dir: 1 | -1) => {
    const el = ref.current
    if (!el) return
    const items = Array.from(el.children) as HTMLElement[]
    if (!items.length) return
    const pad = parseFloat(getComputedStyle(el).paddingLeft) || 0
    const max = el.scrollWidth - el.clientWidth
    // Exact snap positions, so a smooth scroll never needs a last-moment correction.
    const snaps = items.map((it) => Math.min(max, Math.max(0, it.offsetLeft - pad)))
    const step = items[1] ? items[1].offsetLeft - items[0].offsetLeft : items[0].offsetWidth
    const perView = Math.max(1, Math.floor((el.clientWidth - pad * 2) / step))
    const current = snaps.findIndex((s) => s >= el.scrollLeft - 2)
    const idx = Math.min(items.length - 1, Math.max(0, (current < 0 ? items.length - 1 : current) + dir * perView))
    el.scrollTo({ left: snaps[idx], behavior: 'smooth' })
  }

  // Trail as a scrubber. While dragging, snapping is paused so the row follows the
  // pointer exactly; on release it glides to the nearest card.
  const scrubTo = (clientX: number, smooth: boolean) => {
    const el = ref.current
    const tr = trailRef.current
    if (!el || !tr) return
    const r = tr.getBoundingClientRect()
    const f = Math.min(1, Math.max(0, (clientX - r.left) / r.width))
    el.scrollTo({ left: f * (el.scrollWidth - el.clientWidth), behavior: smooth ? 'smooth' : 'auto' })
  }
  const onTrailDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    dragging.current = false
    e.currentTarget.setPointerCapture(e.pointerId)
    e.currentTarget.dataset.downX = String(e.clientX)
  }
  const onTrailMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const downX = Number(e.currentTarget.dataset.downX)
    if (!e.currentTarget.hasPointerCapture(e.pointerId) || Number.isNaN(downX)) return
    if (!dragging.current && Math.abs(e.clientX - downX) < 4) return
    if (!dragging.current) {
      dragging.current = true
      if (ref.current) ref.current.style.scrollSnapType = 'none'
      e.currentTarget.classList.add('is-dragging')
    }
    scrubTo(e.clientX, false)
  }
  const onTrailUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = ref.current
    const tr = e.currentTarget
    if (tr.hasPointerCapture(e.pointerId)) tr.releasePointerCapture(e.pointerId)
    delete tr.dataset.downX
    tr.classList.remove('is-dragging')
    if (dragging.current) {
      dragging.current = false
      if (el) {
        el.style.scrollSnapType = ''
        // Settle on the nearest card.
        const pad = parseFloat(getComputedStyle(el).paddingLeft) || 0
        const max = el.scrollWidth - el.clientWidth
        const snaps = (Array.from(el.children) as HTMLElement[]).map((c) => Math.min(max, Math.max(0, c.offsetLeft - pad)))
        const nearest = snaps.reduce((a, b) => (Math.abs(b - el.scrollLeft) < Math.abs(a - el.scrollLeft) ? b : a), 0)
        el.scrollTo({ left: nearest, behavior: 'smooth' })
      }
    } else if (e.type === 'pointerup') scrubTo(e.clientX, true)
  }
  const onTrailKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const el = ref.current
    if (!el) return
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') go(1)
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') go(-1)
    else if (e.key === 'Home') el.scrollTo({ left: 0, behavior: 'smooth' })
    else if (e.key === 'End') el.scrollTo({ left: el.scrollWidth, behavior: 'smooth' })
    else return
    e.preventDefault()
  }

  const items = Children.toArray(children)

  return (
    <div>
      <div
        ref={ref}
        role="region"
        aria-label={label}
        tabIndex={0}
        className="rail rail-stagger reveal gutter-x relative flex gap-4 overflow-x-auto pb-4 pt-2"
      >
        {items.map((child, i) => (
          <div key={i} className="rail-item shrink-0">
            <div className="rail-anim" style={{ '--i': i } as React.CSSProperties}>
              {child}
            </div>
          </div>
        ))}
      </div>

      {/* The trail is the control: click to glide there, drag the hiker to scrub, arrows to step. */}
      <div className={`rail-trail gutter-x mt-2 ${ends.scrollable ? '' : 'hidden'}`}>
        <div
          ref={trailRef}
          role="slider"
          tabIndex={ends.scrollable ? 0 : -1}
          aria-label={`Scroll ${label}`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={0}
          aria-valuetext={ends.start ? 'At the start' : ends.end ? 'At the end' : 'Part way'}
          className="trail rail-scrubber relative cursor-pointer touch-none select-none rounded-xl py-1 outline-offset-4"
          onPointerDown={onTrailDown}
          onPointerMove={onTrailMove}
          onPointerUp={onTrailUp}
          onPointerCancel={onTrailUp}
          onKeyDown={onTrailKey}
        >
          <FootTrail width={trailW} prints={prints} />
        </div>
      </div>
    </div>
  )
}

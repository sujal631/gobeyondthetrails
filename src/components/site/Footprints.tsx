/* Shared footprint geometry: boot prints alternating left/right along a
   gently winding line. Used by the rail progress trail and the trail
   graphics on the Trips page. Server-safe (no hooks). */

export type Print = { x: number; y: number; a: number; cx: number; cy: number }

export const PRINT_STEP = 21 // px between prints
const WAVE = 300 // px per bend
const AMP = 7

export function trailPrints(width: number, height = 36, opts: { amp?: number; wave?: number; phase?: number; step?: number } = {}): Print[] {
  const amp = opts.amp ?? AMP
  const k = (2 * Math.PI) / (opts.wave ?? WAVE)
  const phase = opts.phase ?? 0
  const n = Math.max(2, Math.floor((width - 16) / (opts.step ?? PRINT_STEP)) + 1)
  // Spread the prints so the first sits at the left edge and the last at the right
  // edge (a fixed step would leave the remainder as a gap on the right).
  const step = (width - 16) / (n - 1)
  return Array.from({ length: n }, (_, i) => {
    const x = 8 + i * step
    const a = Math.atan2(amp * k * Math.cos(k * x + phase), 1)
    const side = i % 2 === 0 ? -1 : 1 // left foot, right foot
    const cy = height / 2 + amp * Math.sin(k * x + phase)
    return { x: x - Math.sin(a) * side * 4.5, y: cy + Math.cos(a) * side * 4.5, a: (a * 180) / Math.PI + 90, cx: x, cy }
  })
}

/** One boot print, toe pointing up (-y); rotate it to the walking direction. */
export function BootPrint() {
  return (
    <>
      <path d="M0 -6.2 C2.6 -6.2 3.3 -3.6 3 -1.4 C2.8 0.2 2 0.9 1.9 1.6 L-1.9 1.6 C-2 0.9 -2.8 0.2 -3 -1.4 C-3.3 -3.6 -2.6 -6.2 0 -6.2 Z" />
      <path d="M-2.2 2.6 L2.2 2.6 C2.4 4.6 1.6 6.2 0 6.2 C-1.6 6.2 -2.4 4.6 -2.2 2.6 Z" />
    </>
  )
}

/** A footprint trail of a fixed width. Each print carries --t (0–1, how far along it is) for timed reveals. */
export function FootprintLine({ width, height = 36, className = '', phase = 0, step }: { width: number; height?: number; className?: string; phase?: number; step?: number }) {
  const prints = trailPrints(width, height, { phase, step })
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className={className} aria-hidden fill="currentColor" preserveAspectRatio="xMidYMid meet">
      {prints.map((p, i) => (
        <g key={i} transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${p.a.toFixed(1)})`} className="fp-step" style={{ '--i': i, '--t': (p.x / width).toFixed(3) } as React.CSSProperties}>
          <BootPrint />
        </g>
      ))}
    </svg>
  )
}

/** How far the legs swing either side, in degrees. */
const SWING = 22

/**
 * Pose a hiker's legs from the distance walked, counted in footprints: a foot
 * lands exactly as he reaches each print, so legs and trail can never drift
 * apart. `null` stands him still.
 */
export function poseLegs(figure: ParentNode, steps: number | null) {
  const angle = steps === null ? 0 : SWING * Math.cos(Math.PI * steps)
  figure.querySelector<SVGElement>('.walk-leg-a')?.style.setProperty('rotate', `${angle}deg`)
  figure.querySelector<SVGElement>('.walk-leg-b')?.style.setProperty('rotate', `${-angle}deg`)
}

/** The sun-hat hiker with his map, drawn in a 32×32 box (feet at y≈29.6). Legs are separate so they can swing. */
export function HikerFigure() {
  return (
    <>
      <g transform="rotate(9 15 19)">
        <circle cx="16.4" cy="5" r="2.6" />
        <path d="M14 3.4 C14 1.4 15.1 0.5 16.5 0.5 C17.9 0.5 19 1.4 19 3.4 Z" />
        <path d="M12.2 3.3 L20.9 3.3 C21.5 3.3 21.5 4.4 20.9 4.4 L12.2 4.4 C11.6 4.4 11.6 3.3 12.2 3.3 Z" />
        <path d="M9.4 9.2 C9.4 7.6 10.6 6.6 12 6.8 L13.8 7.2 L13.4 17.8 L10.6 17.8 C9.9 17.8 9.4 17.3 9.4 16.6 Z" />
        <path d="M13.2 8.6 C15 7.6 17.2 7.8 18.6 9 L17.9 19.4 L13.4 19.4 Z" />
        <path d="M17.6 10.4 L21.6 12" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" fill="none" />
        <path d="M20.4 8.4 L22.9 9.3 L22.9 15.9 L20.4 15 Z" />
        <path d="M23.5 9.3 L26 8.4 L26 15 L23.5 15.9 Z" />
        <path d="M26.6 8.4 L29.1 9.3 L29.1 15.9 L26.6 15 Z" />
      </g>
      {/* Two legs swinging in turn from the hip. */}
      <g className="walk-leg walk-leg-a">
        <path d="M16 18.8 L16 24.5 L16.4 29.4" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <path d="M16.2 29.6 L19.2 29.6" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" />
      </g>
      <g className="walk-leg walk-leg-b">
        <path d="M15 18.8 L15 24.5 L15.4 29.4" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <path d="M15.2 29.6 L18.2 29.6" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" />
      </g>
    </>
  )
}

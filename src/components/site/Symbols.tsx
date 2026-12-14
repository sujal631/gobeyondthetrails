/**
 * Flat cut-paper symbol family. Single colour (currentColor), slightly
 * irregular so they read as hand-cut rather than icon-font.
 */
type P = { className?: string; title?: string }

const svg = (title: string | undefined) =>
  title ? { role: 'img' as const, 'aria-label': title } : { 'aria-hidden': true as const }

export function Sun({ className, title }: P) {
  const rays = Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * Math.PI * 2
    const long = i % 2 === 0
    const r1 = 30
    const r2 = long ? 48 : 42
    const w = long ? 0.09 : 0.07
    const pt = (r: number, ang: number) => `${50 + r * Math.cos(ang)},${50 + r * Math.sin(ang)}`
    return `M${pt(r1, a - w)} L${pt(r2, a + (i % 3) * 0.01)} L${pt(r1, a + w)} Z`
  })
  return (
    <svg viewBox="0 0 100 100" className={className} {...svg(title)}>
      <path d={rays.join(' ')} fill="currentColor" />
      <circle cx="50" cy="50" r="24" fill="currentColor" />
    </svg>
  )
}

export function Peak({ className, title }: P) {
  return (
    <svg viewBox="0 0 100 80" className={className} {...svg(title)}>
      <path
        fillRule="evenodd"
        fill="currentColor"
        d="M2 78 L34 22 L45 38 L61 6 L98 78 Z M53 22 L61 6 L70 25 L64 21 L59 28 L56 23 Z M30 30 L34 22 L39 30 L35 28 Z"
      />
    </svg>
  )
}

export function Tent({ className, title }: P) {
  return (
    <svg viewBox="0 0 100 80" className={className} {...svg(title)}>
      <path
        fillRule="evenodd"
        fill="currentColor"
        d="M50 6 L54 12 L96 76 L4 76 L46 12 Z M50 34 L34 76 L66 76 Z"
      />
      <path d="M50 6 L50 0" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
    </svg>
  )
}

export function Wave({ className, title }: P) {
  return (
    <svg viewBox="0 0 100 60" className={className} fill="none" {...svg(title)}>
      {[12, 30, 48].map((y, i) => (
        <path
          key={y}
          d={`M${6 + i * 2} ${y} q11 -10 22 0 t22 0 t22 0 t22 0`}
          stroke="currentColor"
          strokeWidth="7"
          strokeLinecap="round"
        />
      ))}
    </svg>
  )
}

export function Leaf({ className, title }: P) {
  return (
    <svg viewBox="0 0 100 100" className={className} {...svg(title)}>
      {[0, 90, 180, 270].map((deg) => (
        <path
          key={deg}
          transform={`rotate(${deg + 6} 50 50)`}
          d="M50 50 C 38 36, 40 14, 50 4 C 60 14, 62 36, 50 50 Z"
          fill="currentColor"
        />
      ))}
    </svg>
  )
}

export function Volcano({ className, title }: P) {
  return (
    <svg viewBox="0 0 100 80" className={className} {...svg(title)}>
      <path fill="currentColor" d="M4 78 L38 26 L46 30 L54 25 L62 28 L96 78 Z" />
      <path
        fill="currentColor"
        d="M44 18 C 40 10, 48 8, 47 2 C 54 6, 52 12, 58 10 C 60 16, 54 20, 50 19 Z"
        opacity="0.9"
      />
    </svg>
  )
}

export const symbolFor = { sun: Sun, peak: Peak, tent: Tent, wave: Wave, leaf: Leaf, volcano: Volcano }
export type SymbolName = keyof typeof symbolFor

/** Strip of silhouettes for section sign-offs. */
export function SymbolStrip({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-end justify-center gap-5 ${className}`} aria-hidden>
      <Peak className="h-14 w-auto -rotate-3" />
      <Sun className="h-12 w-12 rotate-6" />
      <Tent className="h-12 w-auto" />
      <Leaf className="h-11 w-11 -rotate-12" />
      <Volcano className="h-14 w-auto rotate-2" />
    </div>
  )
}

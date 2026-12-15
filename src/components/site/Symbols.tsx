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

export function Palm({ className, title }: P) {
  return (
    <svg viewBox="0 0 100 80" className={className} {...svg(title)}>
      <path fill="currentColor" d="M47 30 C 55 45, 55 62, 50 78 L 62 78 C 66 60, 62 42, 54 29 Z" />
      <path fill="currentColor" d="M50 28 C 40 14, 22 14, 10 28 C 24 24, 36 27, 50 32 Z" />
      <path fill="currentColor" d="M50 28 C 60 12, 80 12, 92 26 C 78 23, 64 26, 52 32 Z" />
      <path fill="currentColor" d="M50 28 C 40 30, 26 40, 24 56 C 32 44, 42 36, 53 33 Z" />
      <path fill="currentColor" d="M52 28 C 64 30, 76 40, 78 54 C 70 44, 60 36, 50 33 Z" />
      <path fill="currentColor" d="M50 28 C 44 16, 48 7, 60 3 C 55 11, 55 20, 55 29 Z" />
    </svg>
  )
}

export function Beach({ className, title }: P) {
  return (
    <svg viewBox="0 0 100 80" className={className} {...svg(title)}>
      <path fill="currentColor" d="M12 40 C 14 12, 58 -2, 80 22 C 72 20, 66 24, 64 29 C 58 22, 48 22, 44 33 C 38 28, 30 29, 27 37 C 22 34, 16 35, 12 40 Z" />
      <path d="M46 26 L60 70" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <path fill="currentColor" d="M6 78 C 22 66, 46 66, 60 71 C 74 65, 88 68, 95 78 Z" />
    </svg>
  )
}

export function Island({ className, title }: P) {
  return (
    <svg viewBox="0 0 100 80" className={className} {...svg(title)}>
      <path fill="currentColor" d="M20 62 C 30 44, 68 42, 80 62 Z" />
      <path d="M50 50 C 52 40, 52 32, 49 24" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <path fill="currentColor" d="M49 22 C 40 12, 28 13, 20 23 C 31 20, 40 21, 49 26 Z" />
      <path fill="currentColor" d="M49 22 C 58 10, 72 11, 80 22 C 69 19, 59 21, 50 27 Z" />
      <path d="M8 72 q10 -7 20 0 t20 0 t20 0 t20 0" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function Cactus({ className, title }: P) {
  return (
    <svg viewBox="0 0 100 80" className={className} {...svg(title)}>
      <path fill="currentColor" d="M43 76 L43 56 L32 56 C 24 56, 20 50, 20 42 L20 30 C 20 23, 31 23, 31 30 L31 42 C 31 45, 33 46, 36 46 L43 46 L43 14 C 43 2, 58 2, 58 14 L58 36 L65 36 C 68 36, 69 34, 69 31 L69 22 C 69 15, 80 15, 80 22 L80 33 C 80 42, 75 47, 67 47 L58 47 L58 76 Z" />
    </svg>
  )
}

export function Canyon({ className, title }: P) {
  return (
    <svg viewBox="0 0 100 80" className={className} {...svg(title)}>
      <path fill="currentColor" d="M3 78 L8 40 L18 37 L20 18 L36 16 L39 46 L47 62 L55 62 L61 40 L64 27 L84 25 L87 43 L94 46 L98 78 Z" />
    </svg>
  )
}

export function Pine({ className, title }: P) {
  return (
    <svg viewBox="0 0 100 80" className={className} {...svg(title)}>
      <path fill="currentColor" d="M50 3 L68 26 L60 26 L75 45 L65 45 L84 66 L55 65 L55 78 L44 78 L44 65 L16 66 L35 45 L25 45 L40 26 L32 26 Z" />
    </svg>
  )
}

export function Falls({ className, title }: P) {
  return (
    <svg viewBox="0 0 100 80" className={className} {...svg(title)}>
      <path fill="currentColor" d="M4 10 L34 14 L36 24 L34 62 L4 66 Z" />
      <path fill="currentColor" d="M96 10 L66 14 L64 24 L66 62 L96 66 Z" />
      <path d="M43 16 C 41 30, 45 44, 42 60" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M57 16 C 55 32, 59 44, 57 60" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M20 74 q10 -7 20 0 t20 0 t20 0" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function Flower({ className, title }: P) {
  return (
    <svg viewBox="0 0 100 100" className={className} {...svg(title)}>
      {[0, 72, 144, 216, 288].map((deg) => (
        <path key={deg} transform={`rotate(${deg + 4} 50 50)`} d="M50 43 C 34 34, 34 8, 50 4 C 66 8, 66 34, 50 43 Z" fill="currentColor" />
      ))}
      <circle cx="50" cy="50" r="6" fill="currentColor" />
    </svg>
  )
}

export function City({ className, title }: P) {
  return (
    <svg viewBox="0 0 100 80" className={className} {...svg(title)}>
      <path fill="currentColor" fillRule="evenodd" d="M6 78 L6 42 L22 40 L22 78 Z M26 78 L26 16 L45 12 L45 78 Z M32 24 h7 v7 h-7 Z M32 40 h7 v7 h-7 Z M32 56 h7 v7 h-7 Z M49 78 L49 34 L60 24 L71 34 L71 78 Z M75 78 L75 46 L94 48 L94 78 Z" />
    </svg>
  )
}

export function Temple({ className, title }: P) {
  return (
    <svg viewBox="0 0 100 80" className={className} {...svg(title)}>
      <path fill="currentColor" d="M47 2 L53 2 L54 12 C 62 13, 66 19, 66 27 L34 27 C 34 19, 38 13, 46 12 Z M29 31 L71 31 L69 40 L31 40 Z M22 44 C 28 46, 72 46, 78 44 L86 62 L14 62 Z M8 66 L92 66 L96 78 L4 78 Z" />
    </svg>
  )
}

export function Compass({ className, title }: P) {
  return (
    <svg viewBox="0 0 100 100" className={className} {...svg(title)}>
      <path d="M50 7 C 73 6, 93 26, 93 50 C 94 74, 74 93, 50 93 C 26 94, 7 74, 7 50 C 6 26, 26 7, 50 7 Z" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <path fill="currentColor" d="M68 30 L57 56 L44 44 Z" />
      <path fill="currentColor" opacity="0.55" d="M32 70 L43 44 L56 57 Z" />
    </svg>
  )
}

export function Boot({ className, title }: P) {
  return (
    <svg viewBox="0 0 100 80" className={className} {...svg(title)}>
      <path fill="currentColor" d="M24 6 L52 4 L54 34 C 62 44, 80 44, 90 52 C 94 56, 94 62, 92 66 L22 68 C 20 46, 26 28, 24 6 Z M22 71 L92 69 L91 78 L82 78 L79 74 L72 78 L62 78 L59 74 L52 78 L42 78 L39 74 L32 78 L22 78 Z" />
    </svg>
  )
}

export function Camera({ className, title }: P) {
  return (
    <svg viewBox="0 0 100 80" className={className} {...svg(title)}>
      <path fill="currentColor" fillRule="evenodd" d="M8 24 L28 22 L35 10 L63 9 L70 22 L93 24 L94 72 L7 74 Z M50 30 C 36 30, 31 40, 32 48 C 32 60, 42 66, 50 66 C 62 66, 69 57, 68 47 C 68 37, 60 30, 50 30 Z" />
    </svg>
  )
}

export function Fish({ className, title }: P) {
  return (
    <svg viewBox="0 0 100 80" className={className} {...svg(title)}>
      <path fill="currentColor" fillRule="evenodd" d="M6 40 C 22 14, 54 12, 70 34 L94 18 C 89 32, 89 48, 95 62 L70 46 C 54 68, 22 66, 6 40 Z M26 30 a5 5 0 1 0 0.1 0 Z" />
    </svg>
  )
}

export function Bird({ className, title }: P) {
  return (
    <svg viewBox="0 0 100 80" className={className} {...svg(title)}>
      <path fill="currentColor" d="M3 30 C 20 16, 38 20, 50 38 C 62 18, 80 14, 97 26 C 80 26, 66 36, 55 54 C 52 60, 46 58, 45 53 C 35 37, 20 30, 3 30 Z" />
    </svg>
  )
}

export const symbolFor = {
  peak: Peak,
  sun: Sun,
  tent: Tent,
  wave: Wave,
  leaf: Leaf,
  volcano: Volcano,
  palm: Palm,
  beach: Beach,
  island: Island,
  cactus: Cactus,
  canyon: Canyon,
  pine: Pine,
  falls: Falls,
  flower: Flower,
  city: City,
  temple: Temple,
  compass: Compass,
  boot: Boot,
  camera: Camera,
  fish: Fish,
  bird: Bird,
}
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

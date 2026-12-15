/**
 * A string of Himalayan prayer flags (lungta), in their traditional order:
 * blue (sky), white (wind), red (fire), green (water), yellow (earth).
 *
 * One word of Om Mani Padme Hum per flag, in reading order along the string, in
 * Tibetan script from a verified public-domain source (public/flags/mani-*.webp;
 * see public/flags/SOURCE.txt).
 * Never retype or redraw the script. Flags hang high (strung across a ridge or the
 * sky), never near the ground.
 *
 * Motion is CSS only (.lungta-* in styles.css).
 */
import './flags.css'

const COLORS = ['#2f6fb8', '#f3efe3', '#c4382c', '#2f8a4c', '#e6b523'] // blue, white, red, green, yellow
const WORDS = ['1-om', '2-mani', '3-padme', '4-hum']

export function PrayerFlags({
  count,
  sag = 34,
  className = '',
  onPhoto = false,
}: {
  count: number
  sag?: number
  className?: string
  /** Light rope for photos; the default earth-brown rope is for the sage band. */
  onPhoto?: boolean
}) {
  // Rope follows a parabola: y(f) = 4·sag·f·(1−f). The quadratic Bézier below draws the same curve.
  const flags = Array.from({ length: count }, (_, i) => {
    const f = (i + 0.5) / count
    const y = 4 * sag * f * (1 - f)
    const slope = (4 * sag * (1 - 2 * f)) / 1200 // assume ~1200px wide for the hanging angle
    // Deterministic "randomness" so server and browser render the same flags.
    const r = (n: number) => ((Math.sin((i + 1) * n) * 10000) % 1 + 1) % 1
    return {
      i,
      left: f * 100,
      top: y,
      angle: (Math.atan(slope) * 180) / Math.PI,
      color: COLORS[i % COLORS.length],
      // The first flag hangs just off-screen, so reading starts with Om on the second.
      word: WORDS[(i + WORDS.length - 1) % WORDS.length],
      dur: 2.3 + r(12.9) * 1.6,
      delay: -r(78.2) * 3,
    }
  })

  return (
    // The string is a little wider than its box, so the rope runs in from beyond one
    // edge of the screen and out past the other (the box's parent clips it).
    <div className={`lungta pointer-events-none select-none ${onPhoto ? 'lungta-on-photo' : ''} ${className}`} aria-hidden>
      <div className="lungta-string relative -left-[3%] h-full w-[106%]">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-x-0 top-0 w-full overflow-visible" style={{ height: sag * 2 }}>
          <path d={`M0 0 Q50 100 100 0`} fill="none" stroke={onPhoto ? 'rgb(250 246 234 / 0.85)' : '#6b5d4d'} strokeWidth="1.5" vectorEffect="non-scaling-stroke" className={onPhoto ? 'lungta-rope-photo' : 'lungta-rope'} />
        </svg>
        {flags.map((fl) => (
          <span
            key={fl.i}
            className="lungta-hang absolute"
            style={{ left: `${fl.left}%`, top: fl.top, rotate: `${fl.angle}deg`, width: `${(62 / count).toFixed(2)}%` } as React.CSSProperties}
          >
            <span
              className="lungta-flag"
              style={{ '--flag': fl.color, '--print': `url(/flags/mani-${fl.word}.webp)`, '--dur': `${fl.dur.toFixed(2)}s`, '--delay': `${fl.delay.toFixed(2)}s` } as React.CSSProperties}
            />
          </span>
        ))}
      </div>
    </div>
  )
}

/**
 * Flags strung across the sky of a hero photo, edge to edge, just below the
 * header. Lives inside .hero-media so it shrinks with the photo on scroll.
 * Only for Himalayan pages (home, and trips/places/stories in the Himalayas).
 */
export function HeroFlags() {
  return (
    <div className="absolute inset-x-0 top-[70px] h-[120px] [overflow-x:clip] md:top-[78px]" aria-hidden>
      <PrayerFlags onPhoto count={10} sag={18} className="h-full md:hidden" />
      <PrayerFlags onPhoto count={26} sag={46} className="hidden h-full md:block" />
    </div>
  )
}

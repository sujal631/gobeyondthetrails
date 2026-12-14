/**
 * Elevation profile drawn from the day-by-day high points of a trek.
 * The site's signature graphic: every trip and itinerary gets its own skyline.
 */
type Day = { title?: string | null; altitudeM?: number | null }

type Props = {
  days: Day[]
  variant?: 'mini' | 'full'
  className?: string
  tone?: 'moss' | 'cream' | 'olive'
}

function smoothPath(pts: Array<[number, number]>) {
  if (pts.length < 2) return ''
  let d = `M${pts[0][0]},${pts[0][1]}`
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i]
    const [x1, y1] = pts[i + 1]
    const cx = (x0 + x1) / 2
    d += ` C${cx},${y0} ${cx},${y1} ${x1},${y1}`
  }
  return d
}

const tones = {
  moss: { fill: 'var(--color-moss)', fillOpacity: 0.14, stroke: 'var(--color-moss)', text: 'var(--color-olive)', dot: '#ee6b17' },
  olive: { fill: 'var(--color-olive)', fillOpacity: 0.12, stroke: 'var(--color-olive)', text: 'var(--color-olive)', dot: '#ee6b17' },
  cream: { fill: '#faf9f4', fillOpacity: 0.16, stroke: '#faf9f4', text: '#faf9f4', dot: '#fce1d1' },
}

export function ElevationProfile({ days, variant = 'full', className = '', tone = 'moss' }: Props) {
  const alts = days.map((d) => d.altitudeM).filter((a): a is number => typeof a === 'number' && a > 0)
  if (alts.length < 2) return null

  const W = 1000
  const H = variant === 'mini' ? 120 : 260
  const padX = variant === 'mini' ? 6 : 40
  const padTop = variant === 'mini' ? 12 : 48
  const padBottom = variant === 'mini' ? 6 : 36
  const min = Math.min(...alts)
  const max = Math.max(...alts)
  const lo = Math.max(0, min - (max - min) * 0.25)
  const range = Math.max(1, max - lo)
  const t = tones[tone]

  const pts: Array<[number, number]> = alts.map((a, i) => [
    padX + (i / (alts.length - 1)) * (W - padX * 2),
    padTop + (1 - (a - lo) / range) * (H - padTop - padBottom),
  ])
  const line = smoothPath(pts)
  const area = `${line} L${pts[pts.length - 1][0]},${H} L${pts[0][0]},${H} Z`
  const peakIdx = alts.indexOf(max)
  const [px, py] = pts[peakIdx]
  const label = `Elevation profile: from ${alts[0].toLocaleString()} m to a high point of ${max.toLocaleString()} m over ${alts.length} days`

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className} role="img" aria-label={label} preserveAspectRatio="none">
      <path d={area} fill={t.fill} fillOpacity={t.fillOpacity} />
      <path
        d={line}
        pathLength={1}
        className="profile-line"
        fill="none"
        stroke={t.stroke}
        strokeWidth={variant === 'mini' ? 3 : 2.5}
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
      {variant === 'full' &&
        pts.map(([x, y], i) => (
          <g key={i}>
            <line x1={x} x2={x} y1={y} y2={H - padBottom + 10} stroke={t.stroke} strokeOpacity="0.18" strokeDasharray="3 5" vectorEffect="non-scaling-stroke" />
            {/* A zero-length line with a round cap and a non-scaling stroke is always a true circle,
                however much the chart is stretched to fit its card. */}
            <path
              d={`M${x} ${y} l0 0`}
              stroke={i === peakIdx ? t.dot : t.stroke}
              strokeWidth={i === peakIdx ? 14 : 8}
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          </g>
        ))}
      {variant === 'mini' && <path d={`M${px} ${py} l0 0`} stroke={t.dot} strokeWidth={10} strokeLinecap="round" vectorEffect="non-scaling-stroke" />}
    </svg>
  )
}

/** Day labels + peak callout rendered as HTML so text stays crisp at any width. */
export function ElevationLegend({ days }: { days: Day[] }) {
  const alts = days.map((d) => d.altitudeM ?? 0)
  const max = Math.max(...alts)
  if (!max) return null
  const peak = days[alts.indexOf(max)]
  return (
    <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 text-sm text-earth">
      <span>
        Day 1 · <strong className="font-semibold text-ink">{(days[0].altitudeM ?? 0).toLocaleString()} m</strong>
      </span>
      <span className="flex items-baseline gap-2">
        <span className="hand whitespace-nowrap text-2xl text-ember-ink">top of the trek!</span>
        <strong className="whitespace-nowrap font-semibold text-ink">{max.toLocaleString()} m</strong>
        {peak?.title ? <span>· {peak.title}</span> : null}
      </span>
      <span>
        Day {days.length} ·{' '}
        <strong className="font-semibold text-ink">{(days[days.length - 1].altitudeM ?? 0).toLocaleString()} m</strong>
      </span>
    </div>
  )
}

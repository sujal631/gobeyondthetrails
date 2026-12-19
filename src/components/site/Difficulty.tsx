/**
 * Trail grade as a meter: four bars filled to the level, coloured from moss (easy)
 * to red (strenuous), with the word beside it. Reads at a glance, and the word keeps
 * it accessible (colour is never the only signal).
 */
export const LEVELS = ['easy', 'moderate', 'challenging', 'strenuous'] as const
export type Level = (typeof LEVELS)[number]

export const levelLabel: Record<Level, string> = {
  easy: 'Easy',
  moderate: 'Moderate',
  challenging: 'Challenging',
  strenuous: 'Strenuous',
}

/** One line on what the grade means, for tooltips and screen readers. */
export const levelHint: Record<Level, string> = {
  easy: 'Gentle trails, short days. Fine for most people.',
  moderate: 'Some steady climbs. Comfortable if you walk regularly.',
  challenging: 'Long days, steep or high ground. Good fitness needed.',
  strenuous: 'Very long or very high days. For experienced hikers.',
}

const fill: Record<Level, string> = {
  easy: 'var(--grade-easy)',
  moderate: 'var(--grade-moderate)',
  challenging: 'var(--grade-challenging)',
  strenuous: 'var(--grade-strenuous)',
}

const isLevel = (v: unknown): v is Level => typeof v === 'string' && (LEVELS as readonly string[]).includes(v)

export function Difficulty({
  level,
  size = 'md',
  showLabel = true,
  className = '',
}: {
  level: string | null | undefined
  size?: 'sm' | 'md' | 'lg'
  showLabel?: boolean
  className?: string
}) {
  if (!isLevel(level)) return null
  const n = LEVELS.indexOf(level) + 1
  const bar = size === 'lg' ? 'h-[22px] w-[7px]' : size === 'md' ? 'h-4 w-[5px]' : 'h-3 w-1'
  const steps = size === 'lg' ? ['h-[40%]', 'h-[60%]', 'h-[80%]', 'h-full'] : ['h-[45%]', 'h-[63%]', 'h-[82%]', 'h-full']
  return (
    <span className={`inline-flex items-center gap-2 ${className}`} title={levelHint[level]}>
      <span className={`inline-flex items-end gap-[3px] ${bar.split(' ')[0]}`} aria-hidden>
        {LEVELS.map((_, i) => (
          <span
            key={i}
            className={`${bar.split(' ')[1]} ${steps[i]} rounded-[2px]`}
            style={{ background: i < n ? fill[level] : 'color-mix(in oklab, currentColor 22%, transparent)' }}
          />
        ))}
      </span>
      {showLabel ? <span>{levelLabel[level]}</span> : <span className="sr-only">{levelLabel[level]}</span>}
      <span className="sr-only">: {levelHint[level]}</span>
    </span>
  )
}

/**
 * Section spacing chosen in the Studio's "Edit my site" screen.
 *
 * A section is marked data-space="page.name". Saved values override its padding
 * (and the gap under its heading), separately for desktop and phones. Anything
 * not set keeps the design's own spacing. Only validated keys and whole numbers
 * ever reach the stylesheet.
 */
export type Side = 't' | 'b' | 'g' // space above, space below, gap under the heading
export type Device = 'd' | 'p' // desktop, phone
export type Spacing = Record<string, Partial<Record<Device, Partial<Record<Side, number>>>>>

export const MAX_SPACE = 240
const KEY = /^[a-z]{2,20}\.[a-z][a-z0-9-]{1,30}$/
const DEVICES: Device[] = ['d', 'p']
const SIDES: Side[] = ['t', 'b', 'g']

export function cleanSpacing(value: unknown): Spacing {
  const out: Spacing = {}
  if (!value || typeof value !== 'object') return out
  for (const [key, devices] of Object.entries(value as Record<string, unknown>).slice(0, 200)) {
    if (!KEY.test(key) || !devices || typeof devices !== 'object') continue
    for (const d of DEVICES) {
      const sides = (devices as Record<string, unknown>)[d]
      if (!sides || typeof sides !== 'object') continue
      for (const side of SIDES) {
        const n = (sides as Record<string, unknown>)[side]
        if (typeof n === 'number' && Number.isFinite(n)) ((out[key] ??= {})[d] ??= {})[side] = Math.round(Math.min(MAX_SPACE, Math.max(0, n)))
      }
    }
  }
  return out
}

/** The elements whose top margin is "the gap under the heading". */
export const GAP_TARGETS = ':is(.section-head + *, :has(> .section-head) + *)'

export function spacingCss(value: unknown): string {
  const rules: Record<Device, string[]> = { d: [], p: [] }
  for (const [key, devices] of Object.entries(cleanSpacing(value))) {
    const el = `[data-space="${key}"]`
    for (const d of DEVICES) {
      const s = devices[d]
      if (!s) continue
      if (s.t !== undefined) rules[d].push(`${el}{padding-top:${s.t}px!important}`)
      if (s.b !== undefined) rules[d].push(`${el}{padding-bottom:${s.b}px!important}`)
      if (s.g !== undefined) rules[d].push(`${el} ${GAP_TARGETS}{margin-top:${s.g}px!important}`)
    }
  }
  return [rules.d.length ? `@media (min-width:768px){${rules.d.join('')}}` : '', rules.p.length ? `@media (max-width:767.98px){${rules.p.join('')}}` : ''].join('')
}

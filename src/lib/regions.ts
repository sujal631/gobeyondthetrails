/**
 * Parts of the world a place, trip or story can belong to. The ones listed here
 * are offered straight away; anything else typed in the admin is stored as written.
 */
export const BUILT_IN_REGIONS = [
  { value: 'himalaya', label: 'Himalayas' },
  { value: 'andes', label: 'Andes' },
  { value: 'central-america', label: 'Central America' },
  { value: 'patagonia', label: 'Patagonia' },
  { value: 'north-america', label: 'North America' },
  { value: 'europe', label: 'Europe' },
  { value: 'asia', label: 'Asia' },
  { value: 'africa', label: 'Africa' },
  { value: 'oceania', label: 'Oceania' },
  { value: 'elsewhere', label: 'Elsewhere' },
]

export const regionName = (value: string) => BUILT_IN_REGIONS.find((r) => r.value === value)?.label ?? value

/** "from the Himalayas", but "from Europe". */
export const fromRegion = (value: string) => (value === 'himalaya' || value === 'andes' ? `the ${regionName(value)}` : regionName(value))

/** The regions actually in use: the listed ones in their order, your own A–Z, "Elsewhere" last. */
export function regionsIn(values: (string | null | undefined)[]): string[] {
  const used = new Set(values.filter((v): v is string => Boolean(v)))
  const listed = BUILT_IN_REGIONS.map((r) => r.value)
  const own = [...used].filter((v) => !listed.includes(v)).sort((a, b) => a.localeCompare(b))
  return [...listed.filter((v) => v !== 'elsewhere' && used.has(v)), ...own, ...(used.has('elsewhere') ? ['elsewhere'] : [])]
}

/** What to store for a typed name: a listed region is recognised however it is written. */
export function toRegion(typed: unknown): string | null {
  const name = String(typed ?? '').replace(/\s+/g, ' ').trim().slice(0, 40)
  if (!name) return null
  const low = name.toLowerCase()
  return BUILT_IN_REGIONS.find((r) => r.value === low || r.label.toLowerCase() === low)?.value ?? name
}

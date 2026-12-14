/** The order the owner gave to sections and cards, saved in Site settings. */
export type Layout = { sections: Record<string, string[]>; cards: Record<string, string[]> }

/** Sections that stay where they are: page tops tied to a filter bar, and the footer. */
export const PINNED = new Set(['home.cover', 'journal.stories', 'trips.board', 'places.map', 'places.list', 'trip.overview', 'story.body', 'site.footer'])

/** Rows of cards that can be put in any order (the others follow dates or filters). */
export const CARD_LISTS = new Set(['home.trips', 'home.stories', 'home.places', 'about.places', 'journal.places', 'work.recent'])

const PAGE = /^[a-z]{2,20}$/
const SECTION = /^[a-z]{2,20}\.[a-z][a-z0-9-]{1,30}$/
const SLUG = /^[a-z0-9-]{1,100}$/

const list = (value: unknown, ok: (item: string) => boolean) =>
  Array.isArray(value) ? [...new Set(value.filter((x): x is string => typeof x === 'string' && ok(x)))].slice(0, 100) : []

/** Keeps only well-formed names, whatever was sent. */
export function cleanLayout(value: unknown): Layout {
  const out: Layout = { sections: {}, cards: {} }
  const raw = (value && typeof value === 'object' ? value : {}) as { sections?: unknown; cards?: unknown }
  for (const [page, order] of Object.entries((raw.sections as object) ?? {})) {
    if (!PAGE.test(page)) continue
    const clean = list(order, (k) => SECTION.test(k) && k.startsWith(`${page}.`) && !PINNED.has(k))
    if (clean.length) out.sections[page] = clean
  }
  for (const [key, order] of Object.entries((raw.cards as object) ?? {})) {
    if (!CARD_LISTS.has(key)) continue
    const clean = list(order, (s) => SLUG.test(s))
    if (clean.length) out.cards[key] = clean
  }
  return out
}

/** Cards in the saved order. Ones added since come first, so they are seen. */
export function arrangeCards<T>(items: T[], value: unknown, key: string): T[] {
  const order = cleanLayout(value).cards[key]
  if (!order) return items
  const rank = (item: T) => order.indexOf((item as { slug?: string | null }).slug ?? '')
  return [...items].sort((a, b) => rank(a) - rank(b))
}

/**
 * Puts the listed entries into the saved order, using the places those entries
 * already occupy. Anything not listed stays exactly where it was.
 */
export function arrangeByKey<T>(items: T[], order: string[] | undefined, keyOf: (item: T) => string | undefined): T[] {
  if (!order) return items
  const listed = (item: T) => order.includes(keyOf(item) ?? '')
  const sorted = items.filter(listed).sort((a, b) => order.indexOf(keyOf(a)!) - order.indexOf(keyOf(b)!))
  let next = 0
  return items.map((item) => (listed(item) ? sorted[next++] : item))
}

/** A new order for some keys, keeping the place of saved ones this page doesn't have. */
export function mergeOrder(saved: string[] | undefined, present: string[]): string[] {
  const out = [...present]
  saved?.forEach((key, i) => {
    if (out.includes(key)) return
    const before = saved.slice(0, i).reverse().find((k) => out.includes(k))
    out.splice(before ? out.indexOf(before) + 1 : 0, 0, key)
  })
  return out
}

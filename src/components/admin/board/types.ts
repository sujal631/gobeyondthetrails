export type Card = {
  id: number
  title: string
  image?: string | null
  focal?: string
  badge: { text: string; tone: 'live' | 'draft' | 'muted' | 'warn' | 'soon' | 'wait' }
  facts: string[]
  note?: string | null
  view?: string | null
  /** Which filter chips this card belongs to. */
  tags: string[]
}
export type Filter = { value: string; label: string }

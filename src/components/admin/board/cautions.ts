import { api } from '../studio/api'
import type { Caution, Thing } from './select'
import { photoUses } from './uses'

/** What else is affected by deleting these, collection by collection. */
export const cautions: Record<string, (ids: number[], things: Thing[]) => Promise<Caution>> = {
  async trips(ids, things) {
    const { docs } = await api(`/api/bookings?depth=0&limit=1000&where[trip][in]=${ids.join(',')}`)
    const keep = [...new Set((docs as { trip: number }[]).map((b) => b.trip))]
    const names = things.filter((t) => keep.includes(t.id)).map((t) => t.name)
    return { keep, notes: keep.length ? [`Kept, because people have booked: ${names.join(', ')}. Delete those bookings first, or mark the trip Completed instead.`] : [] }
  },
  async destinations() {
    return { notes: ['Trips and stories that point to these places stay, but lose the link.'] }
  },
  async media(ids, things) {
    const uses = await photoUses(ids)
    const notes = things.filter((t) => uses.has(t.id)).map((t) => `“${t.name}” is on: ${[...new Set(uses.get(t.id))].join(', ')}. That spot will be left without a photo.`)
    return { notes: notes.length ? notes : ['None of these are used on your site.'] }
  },
}

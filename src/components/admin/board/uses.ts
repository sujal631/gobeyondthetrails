import { api } from '../studio/api'
import { toId } from '../canvas/media'

type Doc = Record<string, unknown>

/** Every photo id inside a piece of rich text. */
const inText = (node: unknown, out: Set<number>) => {
  if (!node || typeof node !== 'object') return
  const n = node as { type?: string; value?: unknown; root?: unknown; children?: unknown[] }
  const id = n.type === 'upload' ? toId(n.value) : undefined
  if (id) out.add(id)
  inText(n.root, out)
  n.children?.forEach((c) => inText(c, out))
}

const photosOf = (doc: Doc) => {
  const out = new Set<number>()
  const add = (v: unknown) => [v].flat().forEach((x) => toId(x) && out.add(toId(x)!))
  add(doc.heroImage)
  add(doc.gallery)
  ;(doc.days as Doc[] | undefined)?.forEach((d) => add(d.photos))
  inText(doc.content, out)
  inText(doc.description, out)
  return out
}

const COVERS = ['heroImage', 'portrait', 'aboutHero', 'workHero', 'journalHero', 'tripsHero', 'destinationsHero', 'signoffImage']

/** Where on the site each of these photos is used. */
export async function photoUses(ids: number[]): Promise<Map<number, string[]>> {
  const all = (c: string) => api(`/api/${c}?depth=0&limit=1000&draft=true`).then((r) => r.docs as Doc[])
  const [trips, posts, places, people, settings] = await Promise.all([all('trips'), all('posts'), all('destinations'), all('users'), api('/api/globals/settings?depth=0') as Promise<Doc>])
  const uses = new Map<number, string[]>()
  const note = (id: number, where: string) => ids.includes(id) && uses.set(id, [...(uses.get(id) ?? []), where])
  for (const d of [...trips, ...posts, ...places]) for (const id of photosOf(d)) note(id, String(d.title ?? d.name ?? 'Untitled'))
  for (const p of people) if (toId(p.avatar)) note(toId(p.avatar)!, 'a profile photo')
  for (const key of COVERS) if (toId(settings[key])) note(toId(settings[key])!, 'your site pages')
  const story = new Set<number>()
  inText(settings.aboutStory, story)
  story.forEach((id) => note(id, 'your About story'))
  return uses
}

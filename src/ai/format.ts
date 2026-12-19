/**
 * The house format: one definition of how every story, trip and destination is
 * structured. The AI writer follows it (prompts below), and the Studio's
 * "Structure check" reads it to show what's in place and what's missing.
 *
 * Blocks are plain Markdown/Lexical lists, rendered by Prose.tsx:
 *   facts      every item starts with a **Bold label:**          → facts card
 *   route      a numbered list                                    → route trail
 *   highlights every item starts with "★"                         → highlight cards
 *   do         every item starts with "✓"                         → green-tick list
 *   dont       every item starts with "✕"                         → cross list
 * Day notes (plain text, Itinerary.tsx): "Route: A → B", then short paragraphs,
 * "Highlight: …", "Tip: …", "Heads up: …".
 */

export type Block = 'hook' | 'facts' | 'route' | 'highlights' | 'do' | 'dont' | 'prose' | 'quote'
export type Section = { heading: string | null; block: Block; required: boolean; hint: string; alt?: string[] }
export type FormatKind = 'story' | 'guide' | 'itinerary' | 'gear' | 'trip' | 'destination'

export const FORMATS: Record<FormatKind, { purpose: string; sections: Section[]; days: boolean }> = {
  story: {
    purpose: 'A narrative of a trip the author did, told like a magazine feature: scene first, then everything a reader needs to do it themselves.',
    days: true,
    sections: [
      { heading: null, block: 'hook', required: true, hint: 'Open on one vivid, true moment from the notes (2–4 short paragraphs). End on a turn that makes the reader keep going.' },
      { heading: 'At a glance', block: 'facts', required: true, hint: 'Trek, When, How long, Highest point, Getting there, Where we slept, Best for. Only facts from the notes.' },
      { heading: 'The route in one minute', block: 'route', required: true, hint: 'Each stop or leg as one numbered line: **A → B** and how (road, jeep, on foot), with distance or time when known.' },
      { heading: 'Highlights', block: 'highlights', required: true, hint: '4–6 cards: "★ **Short title.** One or two sentences." The moments the author loved most.' },
      { heading: 'Do this', block: 'do', required: true, hint: '"✓ **Advice.** Why, from what happened." 3–6 items.' },
      { heading: 'Skip this', block: 'dont', required: true, hint: '"✕ **Mistake.** Why, from what happened." 2–5 items.' },
      { heading: 'Would I go back?', block: 'prose', required: true, hint: 'An honest verdict, the best line from the notes as a > quote, and one soft question to the reader.', alt: ['Final thoughts', 'Would I do it again?'] },
    ],
  },
  guide: {
    purpose: 'A practical trek guide a reader can plan from, in the author’s voice.',
    days: true,
    sections: [
      { heading: null, block: 'hook', required: true, hint: 'Why this trek, in 2–3 short paragraphs, from the author’s experience.' },
      { heading: 'At a glance', block: 'facts', required: true, hint: 'Distance, Days, Highest point, Difficulty, Best season, Permits, Start/finish. [[CHECK]] what isn’t in the notes.' },
      { heading: 'The route in one minute', block: 'route', required: true, hint: 'Numbered legs with distance/time.' },
      { heading: 'Highlights', block: 'highlights', required: true, hint: '4–6 ★ cards.' },
      { heading: 'Getting there', block: 'prose', required: true, hint: 'Transport, timings, booking tips.' },
      { heading: 'Do this', block: 'do', required: true, hint: '✓ list.' },
      { heading: 'Skip this', block: 'dont', required: true, hint: '✕ list.' },
      { heading: 'What to pack', block: 'prose', required: false, hint: 'A short bulleted list, only gear from the notes.' },
    ],
  },
  itinerary: {
    purpose: 'A day-by-day plan; the day notes carry most of the detail.',
    days: true,
    sections: [
      { heading: null, block: 'hook', required: true, hint: 'What this itinerary is and who it suits, 2 short paragraphs.' },
      { heading: 'At a glance', block: 'facts', required: true, hint: 'Days, Distance, Highest point, Difficulty, Best season.' },
      { heading: 'The route in one minute', block: 'route', required: true, hint: 'One numbered line per day.' },
      { heading: 'Do this', block: 'do', required: true, hint: '✓ list.' },
      { heading: 'Skip this', block: 'dont', required: false, hint: '✕ list.' },
    ],
  },
  gear: {
    purpose: 'What the author used on a trip, what worked and what didn’t.',
    days: false,
    sections: [
      { heading: null, block: 'hook', required: true, hint: 'The trip and conditions the gear was used in.' },
      { heading: 'At a glance', block: 'facts', required: true, hint: 'Trip, Conditions, Pack weight (if known), Best piece, Leave at home.' },
      { heading: 'What worked', block: 'do', required: true, hint: '✓ **Item.** Why it earned its place.' },
      { heading: 'What didn’t', block: 'dont', required: true, hint: '✕ **Item.** What went wrong.' },
      { heading: 'Would I pack it again?', block: 'prose', required: true, hint: 'Short verdict.' },
    ],
  },
  trip: {
    purpose: 'A trip people can book. It sells by being specific: what you’ll see, how the days go, what’s included, what to bring. Future tense, “we” and “you”.',
    days: true,
    sections: [
      { heading: null, block: 'hook', required: true, hint: 'One paragraph that puts the reader on the trail, ending with the price or what’s included. Then one paragraph on who it suits.' },
      { heading: 'The essentials', block: 'facts', required: true, hint: 'Date, Trail/Route, Distance or Climb, Meet, Group, Price. Only facts from the trip fields and notes.', alt: ['At a glance'] },
      { heading: 'How the days go', block: 'route', required: true, hint: 'Numbered: one line per stage (one-day trips: by time of day).', alt: ['How the day goes'] },
      { heading: 'Bring', block: 'do', required: true, hint: '✓ what to bring, 3–6 items.' },
      { heading: 'Good to know', block: 'dont', required: false, hint: '✕ rules and things not included.' },
    ],
  },
  destination: {
    purpose: 'A place guide: why go, when, what it’s like, built only from the author’s stories and trips there.',
    days: false,
    sections: [
      { heading: null, block: 'hook', required: true, hint: 'Why this place, in 2 short paragraphs from the author’s experience.' },
      { heading: 'At a glance', block: 'facts', required: true, hint: 'Country, Region, Altitude range, Best time to go, Getting there, Good for.' },
      { heading: 'Highlights', block: 'highlights', required: true, hint: '4–6 ★ cards: the places and moments worth going for.' },
      { heading: 'Do this', block: 'do', required: true, hint: '✓ list.' },
      { heading: 'Skip this', block: 'dont', required: false, hint: '✕ list.' },
    ],
  },
}

const blockHowTo: Record<Block, string> = {
  hook: 'plain paragraphs before the first heading',
  facts: 'a bulleted list where EVERY item starts with a bold label and colon, e.g. "- **When:** December 2025"',
  route: 'a numbered list, e.g. "1. **Kathmandu → Tatopani** by road, about 305 km"',
  highlights: 'a bulleted list where EVERY item starts with "★ " then a bold short title, e.g. "- ★ **Frozen lake.** One sentence."',
  do: 'a bulleted list where EVERY item starts with "✓ " then bold advice, e.g. "- ✓ **Carry a headlamp.** Why."',
  dont: 'a bulleted list where EVERY item starts with "✕ " then bold mistake, e.g. "- ✕ **Trusting “two hours”.** Why."',
  prose: 'short paragraphs; a "> " quote line is welcome',
  quote: 'a "> " quote line',
}

/** The format as instructions for the AI writer. */
export function formatPrompt(kind: FormatKind): string {
  const f = FORMATS[kind]
  const lines = f.sections.map((s, i) => {
    const head = s.heading ? `## ${s.heading}` : '(no heading: the opening)'
    return `${i + 1}. ${head}: ${blockHowTo[s.block]}. ${s.hint}${s.required ? '' : ' (optional; leave out if the material is thin)'}`
  })
  return `House format (use these sections, in this order, with these exact headings):
${lines.join('\n')}

${f.purpose}
${f.days ? `\n${DAY_FORMAT}` : ''}`
}

export const DAY_FORMAT = `Day notes (plain text, one block per day, no Markdown):
- First line: "Route: A → B → C" (the stops that day, in order).
- Then 1–3 short paragraphs (2–3 sentences each) of what happened / what you’ll do.
- One line starting "Highlight: " (the moment of the day).
- Optionally one line starting "Tip: " (practical advice) and/or "Heads up: " (a warning).
- Separate everything with blank lines. Day titles are short and specific ("Ten mountains and a sky full of stars"), without "Day 1:".`

/* ------------------------------------------------------------------ */
/* Structure check (Studio sidebar)                                     */
/* ------------------------------------------------------------------ */

type Node = { type?: string; tag?: string; text?: string; format?: number | string; listType?: string; children?: Node[] }
const textOf = (n: Node): string => (n.text ?? '') + (n.children ?? []).map(textOf).join('')
const firstText = (n: Node): string => {
  if (n.type === 'text') return n.text ?? ''
  for (const c of n.children ?? []) {
    const t = firstText(c)
    if (t) return t
  }
  return ''
}

function blockOf(list: Node): Block | null {
  if (list.listType === 'number') return 'route'
  const items = (list.children ?? []).filter((c) => c.type === 'listitem')
  if (!items.length) return null
  const all = (re: RegExp) => items.every((it) => re.test(firstText(it)))
  if (all(/^\s*[✓✔]/)) return 'do'
  if (all(/^\s*[✕✗✘×]/)) return 'dont'
  if (all(/^\s*[★☆]/)) return 'highlights'
  if (items.every((it) => it.children?.[0]?.type === 'text' && (Number(it.children[0].format) & 1) === 1 && /:\s*$/.test(it.children[0].text ?? ''))) return 'facts'
  return null
}

export type CheckRow = { label: string; ok: boolean; required: boolean; hint: string }

/** What's in place and what's missing, for a rich-text body and (optionally) day notes. */
export function checkStructure(kind: FormatKind, doc: unknown, days?: { notes?: string | null }[]): CheckRow[] {
  const f = FORMATS[kind]
  const nodes: Node[] = ((doc as { root?: Node } | null)?.root?.children ?? []) as Node[]
  const headingIdx = nodes.flatMap((n, i) => (n.type === 'heading' && n.tag === 'h2' ? [i] : []))
  const firstHeading = headingIdx[0] ?? nodes.length
  const hasHook = nodes.slice(0, firstHeading).some((n) => n.type === 'paragraph' && textOf(n).trim().length > 40)
  const norm = (s: string) => s.trim().toLowerCase().replace(/’/g, "'").replace(/[?:.!]+$/, '')
  const sectionNodes = (heading: string, alt: string[] = []) => {
    const names = [heading, ...alt].map(norm)
    const i = headingIdx.find((hi) => names.includes(norm(textOf(nodes[hi]))))
    if (i == null) return null
    const next = headingIdx.find((hi) => hi > i) ?? nodes.length
    return nodes.slice(i + 1, next)
  }
  const rows: CheckRow[] = f.sections.map((s) => {
    if (s.block === 'hook') return { label: 'Opening hook', ok: hasHook, required: s.required, hint: s.hint }
    const body = sectionNodes(s.heading!, s.alt)
    let ok = !!body && body.length > 0
    if (ok && ['facts', 'route', 'highlights', 'do', 'dont'].includes(s.block)) {
      ok = body!.some((n) => n.type === 'list' && blockOf(n) === s.block)
    }
    return { label: s.heading!, ok, required: s.required, hint: s.hint }
  })
  if (f.days && days && days.length) {
    const shaped = days.filter((d) => /^route:/im.test(d.notes ?? '') && /^highlight:/im.test(d.notes ?? '')).length
    rows.push({
      label: `Day notes in shape (${shaped}/${days.length})`,
      ok: shaped === days.length,
      required: true,
      hint: 'Each day: a "Route: A → B" line, short paragraphs and a "Highlight:" line (plus "Tip:" / "Heads up:" if useful).',
    })
  }
  return rows
}

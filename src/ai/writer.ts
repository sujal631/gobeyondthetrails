import fs from 'fs/promises'
import path from 'path'
import sharp from 'sharp'
import Anthropic from '@anthropic-ai/sdk'
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod'
import { z } from 'zod'
import type { Media } from '@/payload-types'
import { DAY_FORMAT, formatPrompt, type FormatKind } from './format'

const MODEL = 'claude-opus-5-5'

// Credentials: ANTHROPIC_API_KEY (or an `ant auth login` profile locally).
const client = new Anthropic()

export class WriterError extends Error {}

/* ------------------------------------------------------------------ */
/* Photos → base64 image blocks                                         */
/* ------------------------------------------------------------------ */

async function loadImageBytes(media: Media): Promise<Buffer | null> {
  const name = media.sizes?.card?.filename || media.filename
  if (name) {
    try {
      return await fs.readFile(path.resolve(process.cwd(), 'media', name))
    } catch {
      /* not on local disk (e.g. stored on S3) — fall through to URL */
    }
  }
  const url = media.sizes?.card?.url || media.url
  if (!url) return null
  const base = process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000'
  const res = await fetch(new URL(url, base))
  return res.ok ? Buffer.from(await res.arrayBuffer()) : null
}

export async function toImageBlocks(photos: Media[]) {
  const blocks: Anthropic.Beta.BetaContentBlockParam[] = []
  for (const photo of photos) {
    const raw = await loadImageBytes(photo)
    if (!raw) continue
    // Keep requests small and fast: 1280px longest side is plenty for description.
    const jpeg = await sharp(raw)
      .rotate()
      .resize({ width: 1280, height: 1280, fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 78 })
      .toBuffer()
    const label = [`Photo id=${photo.id}`, photo.location && `location: ${photo.location}`, photo.caption && `caption: ${photo.caption}`]
      .filter(Boolean)
      .join(' · ')
    blocks.push({ type: 'text', text: label })
    blocks.push({
      type: 'image',
      source: { type: 'base64', media_type: 'image/jpeg', data: jpeg.toString('base64') },
    })
  }
  return blocks
}

/* ------------------------------------------------------------------ */
/* Shared system prompt                                                 */
/* ------------------------------------------------------------------ */

function systemPrompt(opts: { author: string; voice?: string | null; rules?: string | null }) {
  return `You are the writing partner of ${opts.author}, a trekker and small-group trip host who writes a travel journal and hosts small-group hikes and treks.

You write AS the author, in first person, in clear, warm, natural English that a reader enjoys and that ranks well in search. Readers are hikers planning their own trips, so every post mixes story with useful, specific detail.

Honesty rules — these matter more than style:
- Use only facts present in the author's notes, itinerary data or what is visible in the photos. Never invent names, prices, times, distances, altitudes, permits, people or events.
- When a useful detail is missing (a permit cost, a teahouse name, a bus time), write the sentence and leave a marker like [[CHECK: permit cost in 2026]] so the author can fill it in. Use as many markers as needed rather than guessing.
- Describe photos only as they appear; do not claim where a photo was taken unless the label or notes say so.
- Keep the author's opinions and feelings from the notes; do not add strong opinions they did not express.

Style:
- Short paragraphs (2–4 sentences). Vary sentence length. Concrete nouns over adjectives. No clichés like "breathtaking", "hidden gem", "nestled", "tapestry", "embark on a journey".
- Metric units first (km, m), imperial in brackets once per post at most.
- Markdown only: ## and ### headings, lists where they help, **bold** sparingly. No H1 (the title is separate). No images or HTML in the body.
${opts.voice ? `\nThe author's voice, in their own words:\n${opts.voice}` : ''}${opts.rules ? `\n\nThe author's hard rules:\n${opts.rules}` : ''}`
}

/* ------------------------------------------------------------------ */
/* Draft a full post from photos + itinerary + notes                    */
/* ------------------------------------------------------------------ */

export const DraftSchema = z.object({
  title: z.string().describe('Specific, searchable title, under 70 characters'),
  excerpt: z.string().describe('1–2 sentence summary for cards and search results'),
  handNote: z.string().describe('A 2–6 word handwritten aside in the author voice, e.g. "worth every blister"'),
  bodyMarkdown: z.string().describe('The full post body in Markdown'),
  metaTitle: z.string(),
  metaDescription: z.string().describe('Under 160 characters'),
  photos: z
    .array(
      z.object({
        id: z.string().describe('The id from the photo label'),
        alt: z.string().describe('Literal description for screen readers, under 120 characters'),
        caption: z.string().describe('Short, human caption in the author voice'),
      }),
    )
    .describe('One entry per photo provided'),
  instagramCaption: z.string(),
  pinterestDescription: z.string(),
  checks: z.array(z.string()).describe('Every [[CHECK: ...]] the author must resolve, as a plain list'),
  days: z
    .array(z.object({ title: z.string(), notes: z.string() }))
    .describe('One entry per itinerary day given, in the same order, rewritten in the day-notes format. Empty if no days were given.'),
})
export type Draft = z.infer<typeof DraftSchema>

export type DraftInput = {
  author: string
  voice?: string | null
  rules?: string | null
  kind: string
  length: 'short' | 'medium' | 'long'
  workingTitle?: string | null
  region?: string | null
  country?: string | null
  difficulty?: string | null
  notes?: string | null
  days: Array<{
    title: string
    place?: string | null
    distanceKm?: number | null
    hours?: number | null
    gainM?: number | null
    altitudeM?: number | null
    notes?: string | null
  }>
  imageBlocks: Anthropic.Beta.BetaContentBlockParam[]
  otherPosts: Array<{ title: string; slug: string }>
}

const lengthGuide = {
  short: 'about 700–900 words',
  medium: 'about 1,300–1,800 words',
  long: 'about 2,200–3,000 words',
}

const kindGuide: Record<string, string> = {
  story: 'A narrative story of the trip with a clear arc, closing with a short "If you go" section of practical tips.',
  guide:
    'A practical trek guide: overview, best season, permits, getting there, day-by-day route summary, accommodation, food, costs, packing, altitude safety, then a short personal closing.',
  itinerary:
    'A day-by-day itinerary. One ### section per day with distance, ascent and highest point when known, then what the day was like and one practical tip.',
  gear: 'A gear write-up: what was used on this trip, what worked, what did not, what to leave at home. Only gear mentioned in the notes.',
}

export async function draftPost(input: DraftInput): Promise<Draft> {
  const itinerary = input.days.length
    ? input.days
        .map((d, i) => {
          const facts = [
            d.place && `slept: ${d.place}`,
            d.distanceKm != null && `${d.distanceKm} km`,
            d.hours != null && `${d.hours} h walking`,
            d.gainM != null && `+${d.gainM} m ascent`,
            d.altitudeM != null && `high point ${d.altitudeM} m`,
          ]
            .filter(Boolean)
            .join(', ')
          return `Day ${i + 1}: ${d.title}${facts ? ` (${facts})` : ''}${d.notes ? `\n  notes: ${d.notes}` : ''}`
        })
        .join('\n')
    : '(no itinerary entered)'

  const kind = (['story', 'guide', 'itinerary', 'gear'] as const).find((k) => k === input.kind) ?? 'story'
  const brief = `Write a ${input.kind} post.
${formatPrompt(kind)}
(Also: ${kindGuide[input.kind] ?? kindGuide.story})
Length: ${lengthGuide[input.length]}.
${input.workingTitle ? `Working title: ${input.workingTitle}\n` : ''}Region: ${input.region ?? 'unknown'} · Country: ${input.country ?? 'unknown'} · Difficulty: ${input.difficulty ?? 'unknown'}

Itinerary data:
${itinerary}

The author's rough notes (may be in any language or broken English — understand them, then write in natural English):
<notes>
${input.notes?.trim() || '(no notes — rely on itinerary and photos, and add [[CHECK]] markers generously)'}
</notes>

Other posts on the site you may link to with Markdown links like [title](/journal/slug) where genuinely relevant (at most 3):
${input.otherPosts.map((p) => `- ${p.title} → /journal/${p.slug}`).join('\n') || '(none yet)'}

The photos follow. Write alt text and a caption for every photo.`

  const response = await client.beta.messages.parse({
    model: MODEL,
    max_tokens: 16000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: { effort: 'high', format: betaZodOutputFormat(DraftSchema) },
    system: systemPrompt(input),
    messages: [{ role: 'user', content: [{ type: 'text', text: brief }, ...input.imageBlocks] }],
  })

  if (response.stop_reason === 'refusal') {
    throw new WriterError('The AI declined this request. Try rewording your notes.')
  }
  if (response.stop_reason === 'max_tokens') {
    throw new WriterError('The draft ran too long. Choose a shorter length and try again.')
  }
  if (!response.parsed_output) throw new WriterError('The AI response could not be read. Please try again.')
  return response.parsed_output
}

/* ------------------------------------------------------------------ */
/* Polish existing writing                                              */
/* ------------------------------------------------------------------ */

export const PolishSchema = z.object({
  bodyMarkdown: z.string(),
  summaryOfChanges: z.array(z.string()).describe('3–6 short bullets describing what changed'),
})
export type Polish = z.infer<typeof PolishSchema>

const polishModes = {
  grammar:
    'Fix grammar, spelling, punctuation and awkward phrasing only. Keep every sentence, fact, opinion and the author\'s personality. Change as little as possible.',
  flow: 'Improve flow and readability: smoother transitions, clearer paragraphs, varied sentences. Keep all facts, structure and personality. Do not add new information.',
  tighten: 'Make it about 20% shorter by cutting repetition and filler. Keep all facts, headings and personality.',
} as const
export type PolishMode = keyof typeof polishModes

export async function polishPost(opts: {
  author: string
  voice?: string | null
  rules?: string | null
  markdown: string
  mode: PolishMode
}): Promise<Polish> {
  const response = await client.beta.messages.parse({
    model: MODEL,
    max_tokens: 16000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: { effort: 'medium', format: betaZodOutputFormat(PolishSchema) },
    system: systemPrompt(opts),
    messages: [
      {
        role: 'user',
        content: `${polishModes[opts.mode]}
Keep any [[CHECK: ...]] markers and Markdown links exactly as they are. Return the full revised post body in Markdown.

<post>
${opts.markdown}
</post>`,
      },
    ],
  })
  if (response.stop_reason === 'refusal') throw new WriterError('The AI declined this request.')
  if (!response.parsed_output) throw new WriterError('The AI response could not be read. Please try again.')
  return response.parsed_output
}

/* ------------------------------------------------------------------ */
/* Restructure existing material into the house format                  */
/* (stories, trips and places, without inventing anything)              */
/* ------------------------------------------------------------------ */

export const RestructureSchema = z.object({
  bodyMarkdown: z.string().describe('The full body in Markdown, in the house format'),
  summary: z.string().describe('Trips: the 1–2 sentence card summary. Places: the 2–3 sentence intro. Stories: the excerpt. Empty if not asked for.'),
  highlights: z.array(z.string()).describe('Trips only: 3–4 short highlight lines (under 60 characters each, no ★). Empty otherwise.'),
  faq: z.array(z.object({ question: z.string(), answer: z.string() })).describe('Trips only: 3–5 questions a booker asks, answered only from the material. Empty otherwise.'),
  days: z.array(z.object({ title: z.string(), notes: z.string() })).describe('One entry per day given, same order, in the day-notes format. Empty if no days were given.'),
  checks: z.array(z.string()).describe('Every [[CHECK: ...]] left in the text, as a plain list'),
  summaryOfChanges: z.array(z.string()).describe('3–6 short bullets describing what changed'),
})
export type Restructure = z.infer<typeof RestructureSchema>

export async function restructure(opts: {
  author: string
  voice?: string | null
  rules?: string | null
  kind: FormatKind
  title: string
  facts: string
  markdown: string
  days: { title: string; notes?: string | null; facts?: string }[]
  extra?: string
}): Promise<Restructure> {
  const who = opts.kind === 'trip' ? 'trip page' : opts.kind === 'destination' ? 'place guide' : `${opts.kind} post`
  const brief = `Rework this ${who} into the house format. You are its editor: pick out the highlights, build the route, turn lessons into Do / Skip lists, and give every section a job. Keep the author’s voice and every true detail; cut repetition.

${formatPrompt(opts.kind)}

Hard rules:
- Use only facts in the material below. Never invent times, prices, distances, altitudes, names or events.
- Where a section needs a fact that isn’t there, write the sentence with a [[CHECK: what’s missing]] marker, or leave an optional section out.
- ${opts.kind === 'trip' ? 'Write to the reader ("you", "we"), future tense. ' : ''}No H1. Use the exact section headings above.
${opts.days.length ? `
${DAY_FORMAT}
Return exactly ${opts.days.length} days, in order.` : ''}

Title: ${opts.title}
Facts from the page fields:
${opts.facts || '(none)'}

${opts.days.length ? `Days (keep their facts; rewrite the notes):
${opts.days.map((d, i) => `Day ${i + 1}: ${d.title}${d.facts ? ` (${d.facts})` : ''}
${d.notes ?? ''}`).join('\n\n')}
` : ''}
${opts.extra ? `Other material from the author (their stories and trips):
${opts.extra}
` : ''}
Current text:
<page>
${opts.markdown || '(empty)'}
</page>`

  const response = await client.beta.messages.parse({
    model: MODEL,
    max_tokens: 16000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: { effort: 'high', format: betaZodOutputFormat(RestructureSchema) },
    system: systemPrompt(opts),
    messages: [{ role: 'user', content: brief }],
  })
  if (response.stop_reason === 'refusal') throw new WriterError('The AI declined this request.')
  if (response.stop_reason === 'max_tokens') throw new WriterError('The result ran too long. Try again, or shorten the notes.')
  if (!response.parsed_output) throw new WriterError('The AI response could not be read. Please try again.')
  return response.parsed_output
}

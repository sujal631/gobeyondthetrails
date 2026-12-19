import type { Endpoint, PayloadRequest } from 'payload'
import {
  convertLexicalToMarkdown,
  convertMarkdownToLexical,
  editorConfigFactory,
} from '@payloadcms/richtext-lexical'
import type { Destination, Media, Post, Trip } from '@/payload-types'
import { draftPost, polishPost, restructure, toImageBlocks, WriterError, type PolishMode } from './writer'
import type { FormatKind } from './format'

const MAX_PHOTOS = 14

const fail = (status: number, error: string) => Response.json({ error }, { status })

async function readBody(req: PayloadRequest): Promise<Record<string, unknown>> {
  try {
    return ((await req.json?.()) as Record<string, unknown>) ?? {}
  } catch {
    return {}
  }
}

const isMedia = (m: unknown): m is Media => typeof m === 'object' && m !== null && 'filename' in m

async function loadContext(req: PayloadRequest) {
  const id = req.routeParams?.id as string | undefined
  if (!id) throw new WriterError('Save the story once before using the AI writer.')
  const post = (await req.payload.findByID({
    collection: 'posts',
    id,
    draft: true,
    depth: 1,
    req,
  })) as Post
  const settings = await req.payload.findGlobal({ slug: 'settings', req })
  const editorConfig = await editorConfigFactory.default({ config: req.payload.config })
  return { id, post, settings, editorConfig }
}

/** POST /api/posts/:id/ai-draft  — writes a full draft into the post. */
export const aiDraftEndpoint: Endpoint = {
  path: '/:id/ai-draft',
  method: 'post',
  handler: async (req) => {
    if (!req.user) return fail(401, 'Please log in.')
    try {
      const body = await readBody(req)
      const length = (['short', 'medium', 'long'] as const).find((l) => l === body.length) ?? 'medium'
      const keepTitle = body.keepTitle === true
      const { id, post, settings, editorConfig } = await loadContext(req)

      // Gather photos: hero, gallery, then per-day photos (unique, capped).
      const seen = new Set<string>()
      const photos: Media[] = []
      const add = (m: unknown) => {
        if (isMedia(m) && !seen.has(String(m.id)) && photos.length < MAX_PHOTOS) {
          seen.add(String(m.id))
          photos.push(m)
        }
      }
      add(post.heroImage)
      post.gallery?.forEach(add)
      post.days?.forEach((d) => d.photos?.forEach(add))

      if (!photos.length && !post.rawNotes?.trim() && !post.days?.length) {
        return fail(400, 'Add some photos, itinerary days or rough notes first — the AI needs material to work from.')
      }

      const others = await req.payload.find({
        collection: 'posts',
        where: { and: [{ _status: { equals: 'published' } }, { id: { not_equals: id } }] },
        limit: 40,
        depth: 0,
        select: { title: true, slug: true },
        req,
      })

      const draft = await draftPost({
        author: settings.authorName || 'the author',
        voice: settings.voiceProfile,
        rules: settings.writingRules,
        kind: post.kind,
        length,
        workingTitle: post.title,
        region: post.region,
        country: post.country,
        difficulty: post.difficulty,
        notes: post.rawNotes,
        days: (post.days ?? []).map((d) => ({
          title: d.title,
          place: d.place,
          distanceKm: d.distanceKm,
          hours: d.hours,
          gainM: d.gainM,
          altitudeM: d.altitudeM,
          notes: d.notes,
        })),
        imageBlocks: await toImageBlocks(photos),
        otherPosts: others.docs
          .filter((p) => p.slug)
          .map((p) => ({ title: p.title, slug: p.slug as string })),
      })

      const content = convertMarkdownToLexical({ editorConfig, markdown: draft.bodyMarkdown })

      await req.payload.update({
        collection: 'posts',
        id,
        draft: true,
        req,
        data: {
          ...(keepTitle ? {} : { title: draft.title }),
          excerpt: draft.excerpt,
          handNote: draft.handNote.slice(0, 60),
          content: content as Post['content'],
          metaTitle: draft.metaTitle.slice(0, 70),
          metaDescription: draft.metaDescription.slice(0, 170),
          social: { instagram: draft.instagramCaption, pinterest: draft.pinterestDescription },
          // Day notes in the house format; every number, place and photo stays as entered.
          ...(post.days?.length && draft.days.length === post.days.length
            ? { days: post.days.map((d, i) => ({ ...d, title: draft.days[i].title || d.title, notes: draft.days[i].notes })) }
            : {}),
        },
      })

      // Fill alt text / captions only where the author hasn't written their own.
      for (const p of draft.photos) {
        const media = photos.find((m) => String(m.id) === p.id)
        if (!media || (media.alt && media.caption)) continue
        await req.payload.update({
          collection: 'media',
          id: media.id,
          req,
          data: { alt: media.alt || p.alt, caption: media.caption || p.caption },
        })
      }

      return Response.json({ ok: true, checks: draft.checks, photos: draft.photos.length })
    } catch (err) {
      if (err instanceof WriterError) return fail(400, err.message)
      req.payload.logger.error({ err }, 'AI draft failed')
      return fail(500, 'The AI writer hit an error. Check the server log and your ANTHROPIC_API_KEY.')
    }
  },
}

/** POST /api/posts/:id/ai-polish — rewrites the existing body. */
export const aiPolishEndpoint: Endpoint = {
  path: '/:id/ai-polish',
  method: 'post',
  handler: async (req) => {
    if (!req.user) return fail(401, 'Please log in.')
    try {
      const body = await readBody(req)
      const mode = (['grammar', 'flow', 'tighten'] as const).find((m) => m === body.mode) ?? 'grammar'
      const { id, post, settings, editorConfig } = await loadContext(req)
      if (!post.content) return fail(400, 'There is no story text to polish yet.')

      const markdown = convertLexicalToMarkdown({ data: post.content, editorConfig })
      if (!markdown.trim()) return fail(400, 'There is no story text to polish yet.')

      const result = await polishPost({
        author: settings.authorName || 'the author',
        voice: settings.voiceProfile,
        rules: settings.writingRules,
        markdown,
        mode: mode as PolishMode,
      })

      await req.payload.update({
        collection: 'posts',
        id,
        draft: true,
        req,
        data: {
          content: convertMarkdownToLexical({
            editorConfig,
            markdown: result.bodyMarkdown,
          }) as Post['content'],
        },
      })
      return Response.json({ ok: true, changes: result.summaryOfChanges })
    } catch (err) {
      if (err instanceof WriterError) return fail(400, err.message)
      req.payload.logger.error({ err }, 'AI polish failed')
      return fail(500, 'The AI writer hit an error. Check the server log and your ANTHROPIC_API_KEY.')
    }
  },
}

/* ------------------------------------------------------------------ */
/* Any page → house format, and polish, for stories, trips and places   */
/* ------------------------------------------------------------------ */

type Slug = 'posts' | 'trips' | 'destinations'
const bodyField: Record<Slug, 'content' | 'description' | 'guide'> = { posts: 'content', trips: 'description', destinations: 'guide' }

const dayFacts = (d: { place?: string | null; distanceKm?: number | null; hours?: number | null; gainM?: number | null; altitudeM?: number | null }) =>
  [d.place && `at ${d.place}`, d.distanceKm != null && `${d.distanceKm} km`, d.hours != null && `${d.hours} h`, d.gainM != null && `+${d.gainM} m`, d.altitudeM != null && `high point ${d.altitudeM} m`]
    .filter(Boolean)
    .join(', ')

const lines = (label: string, items?: { text?: string | null }[] | null) =>
  items?.length ? `${label}: ${items.map((i) => i.text).filter(Boolean).join('; ')}` : ''

export function structureEndpoint(slug: Slug): Endpoint {
  return {
    path: '/:id/ai-structure',
    method: 'post',
    handler: async (req) => {
      if (!req.user) return fail(401, 'Please log in.')
      try {
        const id = req.routeParams?.id as string | undefined
        if (!id) throw new WriterError('Save this page once before using the AI writer.')
        const doc = (await req.payload.findByID({ collection: slug, id, draft: slug !== 'destinations', depth: 0, req })) as Post | Trip | Destination
        const settings = await req.payload.findGlobal({ slug: 'settings', req })
        const editorConfig = await editorConfigFactory.default({ config: req.payload.config })
        const body = (doc as unknown as Record<string, unknown>)[bodyField[slug]]
        const markdown = body ? convertLexicalToMarkdown({ data: body as Post['content'] & object, editorConfig }) : ''

        let kind: FormatKind = 'story'
        let title = ''
        let facts = ''
        let days: { title: string; notes?: string | null; facts?: string }[] = []
        let extra = ''
        if (slug === 'posts') {
          const p = doc as Post
          kind = (['story', 'guide', 'itinerary', 'gear'] as const).find((k) => k === p.kind) ?? 'story'
          title = p.title
          facts = [p.country && `Country: ${p.country}`, p.region && `Region: ${p.region}`, p.difficulty && `Difficulty: ${p.difficulty}`, p.excerpt && `Excerpt: ${p.excerpt}`, p.rawNotes && `Author notes: ${p.rawNotes}`].filter(Boolean).join('\n')
          days = (p.days ?? []).map((d) => ({ title: d.title, notes: d.notes, facts: dayFacts(d) }))
        } else if (slug === 'trips') {
          const tr = doc as Trip
          kind = 'trip'
          title = tr.title
          facts = [
            `Dates: ${tr.startDate?.slice(0, 10)} to ${tr.endDate?.slice(0, 10)}`,
            `Price: ${tr.price} ${tr.currency ?? 'usd'} per person`,
            `Group: ${tr.groupMin}–${tr.groupMax}`,
            tr.difficulty && `Difficulty: ${tr.difficulty}`,
            tr.country && `Country: ${tr.country}`,
            tr.region && `Region: ${tr.region}`,
            tr.summary && `Summary: ${tr.summary}`,
            lines('Highlights', tr.highlights),
            lines('Included', tr.included),
            lines('Not included', tr.excluded),
            tr.faq?.length ? `FAQ: ${tr.faq.map((f) => `${f.question} — ${f.answer}`).join(' | ')}` : '',
            tr.cancellationPolicy && `Cancellation policy: ${tr.cancellationPolicy}`,
          ].filter(Boolean).join('\n')
          days = (tr.days ?? []).map((d) => ({ title: d.title, notes: d.notes, facts: dayFacts(d) }))
        } else {
          const dest = doc as Destination
          kind = 'destination'
          title = dest.name
          facts = [dest.country && `Country: ${dest.country}`, dest.region && `Region: ${dest.region}`, dest.intro && `Intro: ${dest.intro}`].filter(Boolean).join('\n')
          // A place guide is built only from the author's own stories and trips there.
          const [posts, trips] = await Promise.all([
            req.payload.find({ collection: 'posts', where: { and: [{ destination: { equals: id } }, { _status: { equals: 'published' } }] }, depth: 0, limit: 10, req }),
            req.payload.find({ collection: 'trips', where: { and: [{ destination: { equals: id } }, { _status: { equals: 'published' } }] }, depth: 0, limit: 10, req }),
          ])
          extra = [
            ...posts.docs.map((p) => `STORY "${p.title}":\n${p.content ? convertLexicalToMarkdown({ data: p.content, editorConfig }) : p.excerpt ?? ''}\n${(p.days ?? []).map((d) => `- ${d.title}: ${d.notes ?? ''}`).join('\n')}`),
            ...trips.docs.map((tr) => `TRIP "${tr.title}": ${tr.summary ?? ''}`),
          ].join('\n\n').slice(0, 60000)
          if (!extra && !markdown.trim() && !dest.intro) {
            return fail(400, 'Link a story or trip to this place (or write a few lines), so the guide has something true to work from.')
          }
        }
        if (!markdown.trim() && !days.length && !extra && !facts) return fail(400, 'There is nothing here to work from yet.')

        const result = await restructure({
          author: settings.authorName || 'the author',
          voice: settings.voiceProfile,
          rules: settings.writingRules,
          kind,
          title,
          facts,
          markdown,
          days,
          extra,
        })

        const data: Record<string, unknown> = {
          [bodyField[slug]]: convertMarkdownToLexical({ editorConfig, markdown: result.bodyMarkdown }),
        }
        const docDays = (doc as Post | Trip).days
        if (slug !== 'destinations' && docDays?.length && result.days.length === docDays.length) {
          data.days = docDays.map((d, i) => ({ ...d, title: result.days[i].title || d.title, notes: result.days[i].notes }))
        }
        if (result.summary.trim()) {
          if (slug === 'trips') data.summary = result.summary
          if (slug === 'destinations') data.intro = result.summary
        }
        if (slug === 'trips') {
          const tr = doc as Trip
          if (!tr.highlights?.length && result.highlights.length) data.highlights = result.highlights.slice(0, 4).map((text) => ({ text }))
          if (!tr.faq?.length && result.faq.length) data.faq = result.faq
        }

        await req.payload.update({ collection: slug, id, req, ...(slug !== 'destinations' ? { draft: true } : {}), data })
        return Response.json({ ok: true, checks: result.checks, changes: result.summaryOfChanges })
      } catch (err) {
        if (err instanceof WriterError) return fail(400, err.message)
        req.payload.logger.error({ err }, 'AI structure failed')
        return fail(500, 'The AI writer hit an error. Check the server log and your ANTHROPIC_API_KEY.')
      }
    },
  }
}

/** Polish for trips and places (stories use aiPolishEndpoint). */
export function polishEndpoint(slug: 'trips' | 'destinations'): Endpoint {
  return {
    path: '/:id/ai-polish',
    method: 'post',
    handler: async (req) => {
      if (!req.user) return fail(401, 'Please log in.')
      try {
        const id = req.routeParams?.id as string | undefined
        if (!id) throw new WriterError('Save this page once before using the AI writer.')
        const body = await readBody(req)
        const mode = (['grammar', 'flow', 'tighten'] as const).find((m) => m === body.mode) ?? 'grammar'
        const doc = (await req.payload.findByID({ collection: slug, id, draft: slug === 'trips', depth: 0, req })) as Trip | Destination
        const value = (doc as unknown as Record<string, unknown>)[bodyField[slug]]
        if (!value) return fail(400, 'There is no text to polish yet.')
        const settings = await req.payload.findGlobal({ slug: 'settings', req })
        const editorConfig = await editorConfigFactory.default({ config: req.payload.config })
        const markdown = convertLexicalToMarkdown({ data: value as Post['content'] & object, editorConfig })
        if (!markdown.trim()) return fail(400, 'There is no text to polish yet.')
        const result = await polishPost({ author: settings.authorName || 'the author', voice: settings.voiceProfile, rules: settings.writingRules, markdown, mode: mode as PolishMode })
        await req.payload.update({
          collection: slug,
          id,
          req,
          ...(slug === 'trips' ? { draft: true } : {}),
          data: { [bodyField[slug]]: convertMarkdownToLexical({ editorConfig, markdown: result.bodyMarkdown }) },
        })
        return Response.json({ ok: true, changes: result.summaryOfChanges })
      } catch (err) {
        if (err instanceof WriterError) return fail(400, err.message)
        req.payload.logger.error({ err }, 'AI polish failed')
        return fail(500, 'The AI writer hit an error. Check the server log and your ANTHROPIC_API_KEY.')
      }
    },
  }
}

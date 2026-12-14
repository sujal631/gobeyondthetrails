import type { Endpoint, PayloadRequest } from 'payload'
import {
  convertLexicalToMarkdown,
  convertMarkdownToLexical,
  editorConfigFactory,
} from '@payloadcms/richtext-lexical'
import type { Media, Post } from '@/payload-types'
import { draftPost, polishPost, toImageBlocks, WriterError, type PolishMode } from './writer'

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

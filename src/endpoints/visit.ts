import type { Endpoint } from 'payload'
import { sql } from '@payloadcms/db-sqlite'
import { allow } from '../lib/rateLimit'
import { MAX_GAP, visitDay } from '../lib/visits'

const ROBOTS = /bot|crawl|spider|slurp|preview|headless|lighthouse|facebookexternalhit|curl|wget|python/i

/**
 * POST /api/visit — adds one to today's totals. A browser sends it once a day and
 * says only whether it has been here before and, if so, how many days ago.
 * Nothing about the visitor is stored.
 */
export const visit: Endpoint = {
  path: '/visit',
  method: 'post',
  handler: async (req) => {
    const done = new Response(null, { status: 204 })
    // Only our own pages count, not robots and not the signed-in owner.
    const origin = req.headers.get('origin')
    const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host')
    if (!origin || !URL.canParse(origin) || new URL(origin).host !== host) return done
    if (req.user || ROBOTS.test(req.headers.get('user-agent') ?? '')) return done
    if (!(await allow('visit', 20, 60 * 60_000))) return done

    const body = (await req.json?.().catch(() => null)) as { first?: unknown; gap?: unknown } | null
    const fresh = body?.first === true ? 1 : 0
    const gap = Number.isInteger(body?.gap) ? Math.min(MAX_GAP, Math.max(1, body!.gap as number)) : MAX_GAP
    // Built from a checked whole number, so it is safe inside the path.
    const key = `$."${gap}"`
    const start = fresh ? '{}' : JSON.stringify({ [gap]: 1 })
    const now = new Date().toISOString()
    // One statement, so two visitors at the same moment are both counted.
    await (req.payload.db as unknown as { drizzle: { run: (q: unknown) => Promise<unknown> } }).drizzle.run(sql`
      INSERT INTO visits (day, new_visitors, visitors, gaps, created_at, updated_at)
      VALUES (${visitDay()}, ${fresh}, 1, ${start}, ${now}, ${now})
      ON CONFLICT (day) DO UPDATE SET
        new_visitors = new_visitors + ${fresh},
        visitors = visitors + 1,
        gaps = CASE WHEN ${fresh} = 1 THEN gaps
          ELSE json_set(COALESCE(gaps, '{}'), ${key}, COALESCE(json_extract(gaps, ${key}), 0) + 1) END,
        updated_at = ${now}
    `)
    return done
  },
}

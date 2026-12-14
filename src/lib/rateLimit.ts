import { headers } from 'next/headers'

/**
 * Small fixed-window rate limiter for the public forms.
 *
 * It lives in memory, so on serverless hosting each warm instance keeps its own
 * count: it stops scripted bursts and casual abuse, not a distributed attack.
 * For that, put the site behind a WAF/edge rate-limit rule (see SECURITY.md).
 */
const hits = new Map<string, { n: number; reset: number }>()

export async function clientIp(): Promise<string> {
  const h = await headers()
  return (
    h.get('x-nf-client-connection-ip') || // Netlify
    h.get('cf-connecting-ip') || // Cloudflare
    h.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'local'
  )
}

/** true when the caller is still within `limit` requests per `windowMs` for this bucket. */
export async function allow(bucket: string, limit: number, windowMs: number): Promise<boolean> {
  const key = `${bucket}:${await clientIp()}`
  const now = Date.now()
  if (hits.size > 5000) for (const [k, v] of hits) if (v.reset < now) hits.delete(k)
  const cur = hits.get(key)
  if (!cur || cur.reset < now) {
    hits.set(key, { n: 1, reset: now + windowMs })
    return true
  }
  cur.n += 1
  return cur.n <= limit
}

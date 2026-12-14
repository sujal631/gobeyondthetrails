import { cache } from 'react'
import { getPayload } from 'payload'
import config from '@payload-config'
import { copyDefaults, type Copy } from '@/globals/copyDefaults'

export const getPayloadClient = cache(() => getPayload({ config }))

export const getSettings = cache(async () => {
  const payload = await getPayloadClient()
  return payload.findGlobal({ slug: 'settings', depth: 1 })
})

export const siteUrl = () => process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000'

/** Page text from the Studio, with the original wording for any empty box. */
export const getCopy = cache(async (): Promise<Copy> => {
  const payload = await getPayloadClient()
  const saved = (await payload.findGlobal({ slug: 'copy', depth: 0 }).catch(() => ({}))) as Record<string, Record<string, unknown> | undefined>
  const out = {} as Record<string, Record<string, string>>
  for (const [page, lines] of Object.entries(copyDefaults)) {
    out[page] = {}
    for (const [key, fallback] of Object.entries(lines)) {
      const v = saved?.[page]?.[key]
      out[page][key] = typeof v === 'string' && v.trim() ? v.trim() : fallback
    }
  }
  return out as Copy
})

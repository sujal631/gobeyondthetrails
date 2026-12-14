import { headers } from 'next/headers'
import { getPayloadClient } from './payload'

/** True when a logged-in editor opens a page with ?preview=1 (shows drafts). */
export async function isPreview(searchParams: Record<string, string | string[] | undefined>) {
  if (searchParams.preview !== '1') return false
  const payload = await getPayloadClient()
  const { user } = await payload.auth({ headers: await headers() })
  return Boolean(user)
}

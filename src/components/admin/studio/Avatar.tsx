import type { Payload } from 'payload'
import type { Media, User } from '@/payload-types'
import { faceOf } from '@/lib/face'
import { LiveAvatar } from './LiveAvatar'

/** The signed-in person in the top bar: their photo, or their initial. */
export async function Avatar({ user, payload }: { user?: User | null; payload: Payload }) {
  if (!user) return null
  const id = (typeof user.avatar === 'object' ? user.avatar?.id : user.avatar) ?? undefined
  const photo = id ? ((await payload.findByID({ collection: 'media', id, depth: 0, disableErrors: true })) as Media | null) : null
  // The whole picture, not the cropped thumbnail: the saved position is measured on it.
  const src = photo?.sizes?.card?.url ?? photo?.url ?? null
  const frame = (user as { avatarFrame?: unknown }).avatarFrame
  return <LiveAvatar saved={{ src, face: faceOf(frame, photo) }} stamp={`${id}:${JSON.stringify(faceOf(frame))}`} initial={(user.name || user.email).charAt(0).toUpperCase()} />
}

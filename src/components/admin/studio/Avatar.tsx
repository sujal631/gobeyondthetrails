/* eslint-disable @next/next/no-img-element */
import type { Payload } from 'payload'
import type { Media, User } from '@/payload-types'
import { AvatarRefresh } from './AvatarRefresh'
import { faceOf, faceStyle } from '@/lib/face'

/** The signed-in person in the top bar: their photo, or their initial. */
export async function Avatar({ user, payload }: { user?: User | null; payload: Payload }) {
  if (!user) return null
  const id = (typeof user.avatar === 'object' ? user.avatar?.id : user.avatar) ?? undefined
  const photo = id ? ((await payload.findByID({ collection: 'media', id, depth: 0, disableErrors: true })) as Media | null) : null
  // The whole picture, not the cropped thumbnail: the saved position is measured on it.
  const src = photo?.sizes?.card?.url ?? photo?.url
  const frame = (user as { avatarFrame?: unknown }).avatarFrame
  return (
    <span className="st-avatar">
      <AvatarRefresh shown={`${id}:${JSON.stringify(faceOf(frame))}`} />
      {src ? <img src={src} alt="Your account" style={faceStyle(faceOf(frame, photo))} /> : <span aria-label="Your account">{(user.name || user.email).charAt(0).toUpperCase()}</span>}
    </span>
  )
}

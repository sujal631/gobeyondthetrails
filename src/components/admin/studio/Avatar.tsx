/* eslint-disable @next/next/no-img-element */
import type { Payload } from 'payload'
import type { Media, User } from '@/payload-types'
import { AvatarRefresh } from './AvatarRefresh'

/** The signed-in person in the top bar: their photo, or their initial. */
export async function Avatar({ user, payload }: { user?: User | null; payload: Payload }) {
  if (!user) return null
  const id = (typeof user.avatar === 'object' ? user.avatar?.id : user.avatar) ?? undefined
  const photo = id ? ((await payload.findByID({ collection: 'media', id, depth: 0, disableErrors: true })) as Media | null) : null
  const src = photo?.sizes?.thumb?.url ?? photo?.url
  return (
    <span className="st-avatar">
      <AvatarRefresh shown={id} />
      {src ? <img src={src} alt="Your account" style={{ objectPosition: `${photo?.focalX ?? 50}% ${photo?.focalY ?? 50}%` }} /> : <span aria-label="Your account">{(user.name || user.email).charAt(0).toUpperCase()}</span>}
    </span>
  )
}

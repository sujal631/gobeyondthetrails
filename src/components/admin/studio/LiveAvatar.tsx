'use client'

/* eslint-disable @next/next/no-img-element */
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@payloadcms/ui'
import { faceOf, faceStyle, type Face } from '@/lib/face'
import { toId } from '../canvas/media'

export type Shown = { src: string | null; face: Face }
/** Sent while you arrange your own photo, so the top bar shows the same thing; null when you leave. */
export const FACE_EVENT = 'studio:face'

/**
 * The account picture in the top bar, on every admin page. It follows the photo
 * while it is being arranged, redraws once a change is saved, and marks this
 * browser as the owner's so their own visits to the site aren't counted.
 */
export function LiveAvatar({ saved, stamp, initial }: { saved: Shown; stamp: string; initial: string }) {
  const { user } = useAuth()
  const router = useRouter()
  const [preview, setPreview] = useState<Shown | null>(null)

  const mine = user as { avatar?: unknown; avatarFrame?: unknown } | null
  const now = `${toId(mine?.avatar)}:${JSON.stringify(faceOf(mine?.avatarFrame))}`
  const known = Boolean(user)
  useEffect(() => {
    if (known && now !== stamp) router.refresh()
  }, [known, now, stamp, router])

  useEffect(() => {
    try {
      localStorage.setItem('studio-owner', '1')
    } catch {}
    const show = (e: Event) => setPreview((e as CustomEvent<Shown | null>).detail)
    window.addEventListener(FACE_EVENT, show)
    return () => window.removeEventListener(FACE_EVENT, show)
  }, [])

  const { src, face } = preview ?? saved
  return <span className="st-avatar">{src ? <img src={src} alt="Your account" style={faceStyle(face)} /> : <span aria-label="Your account">{initial}</span>}</span>
}

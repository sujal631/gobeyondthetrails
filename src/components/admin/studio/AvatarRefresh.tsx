'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@payloadcms/ui'
import { toId } from '../canvas/media'
import { faceOf } from '@/lib/face'

/**
 * Rides along with the account picture on every admin page. It redraws the top
 * bar when the photo or its position is saved, and marks this browser as the owner's so
 * their own visits to the site aren't counted.
 */
export function AvatarRefresh({ shown }: { shown: string }) {
  const { user } = useAuth()
  const router = useRouter()
  const mine = user as { avatar?: unknown; avatarFrame?: unknown } | null
  const now = `${toId(mine?.avatar)}:${JSON.stringify(faceOf(mine?.avatarFrame))}`
  const known = Boolean(user)
  useEffect(() => {
    try {
      localStorage.setItem('studio-owner', '1')
    } catch {}
  }, [])
  useEffect(() => {
    if (known && now !== shown) router.refresh()
  }, [known, now, shown, router])
  return null
}

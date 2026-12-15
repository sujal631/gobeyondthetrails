'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@payloadcms/ui'
import { toId } from '../canvas/media'

/**
 * Rides along with the account picture on every admin page. It redraws the top
 * bar when a different photo is saved, and marks this browser as the owner's so
 * their own visits to the site aren't counted.
 */
export function AvatarRefresh({ shown }: { shown?: number }) {
  const { user } = useAuth()
  const router = useRouter()
  const now = toId((user as { avatar?: unknown } | null)?.avatar)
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

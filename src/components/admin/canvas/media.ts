import { useEffect, useState } from 'react'
import { api } from '../studio/api'
import type { Photo } from '../studio/photos'

const cache = new Map<number, Photo>()
export const remember = (p: Photo) => cache.set(p.id, p)

/** The photos behind a list of ids, in the same order. Missing ones are fetched once. */
export function usePhotos(ids: number[]): (Photo | undefined)[] {
  const [, draw] = useState(0)
  const key = ids.join(',')
  useEffect(() => {
    const missing = key.split(',').map(Number).filter((id) => id && !cache.has(id))
    if (!missing.length) return
    api(`/api/media?depth=0&limit=${missing.length}&where[id][in]=${missing.join(',')}`)
      .then((r) => {
        ;(r.docs as Photo[]).forEach(remember)
        draw((n) => n + 1)
      })
      .catch(() => {})
  }, [key])
  return ids.map((id) => cache.get(id))
}

/** An upload field's value may arrive as an id or as the whole record. */
export const toId = (v: unknown): number | undefined => (typeof v === 'number' ? v : v && typeof v === 'object' && 'id' in v ? Number((v as { id: number }).id) : typeof v === 'string' && v ? Number(v) : undefined)

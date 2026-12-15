'use client'

import { useEffect, useState } from 'react'
import { useField } from '@payloadcms/ui'
import { Plus } from 'lucide-react'
import { BUILT_IN_REGIONS, regionName, regionsIn, toRegion } from '@/lib/regions'
import { api } from '../studio/api'

/** Tap a region, or add your own. Ones you have added before are offered again. */
export function Region({ path }: { path: string }) {
  const { value, setValue } = useField<string | null>({ path })
  const [used, setUsed] = useState<string[]>([])
  const [adding, setAdding] = useState(false)
  const [typed, setTyped] = useState('')

  useEffect(() => {
    Promise.all(['destinations', 'trips', 'posts'].map((c) => api(`/api/${c}?depth=0&pagination=false&draft=true&select[region]=true`).then((r) => (r.docs as { region?: string }[]).map((d) => d.region))))
      .then((lists) => setUsed(regionsIn(lists.flat())))
      .catch(() => {})
  }, [])

  const options = [...new Set([...BUILT_IN_REGIONS.map((r) => r.value), ...used, ...(value ? [value] : [])])].sort((a, b) => Number(a === 'elsewhere') - Number(b === 'elsewhere'))

  const add = () => {
    let next = toRegion(typed)
    // "florida" picks the "Florida" you already have instead of making a second one.
    next = options.find((o) => o.toLowerCase() === next?.toLowerCase()) ?? next
    if (next) setValue(next)
    setTyped('')
    setAdding(false)
  }

  return (
    <fieldset className="cv-block cv-choice cv-chips">
      <legend className="cv-label">Region</legend>
      <div>
        {options.map((o) => (
          <button type="button" key={o} aria-pressed={value === o} onClick={() => setValue(value === o ? null : o)}>
            <span>{regionName(o)}</span>
          </button>
        ))}
        {!adding && (
          <button type="button" onClick={() => setAdding(true)}>
            <Plus size={16} aria-hidden />
            <span>Add region</span>
          </button>
        )}
      </div>
      {adding && (
        <div className="cv-add-region">
          <input
            autoFocus
            value={typed}
            maxLength={40}
            placeholder="e.g. Florida"
            aria-label="Name of the new region"
            onChange={(e) => setTyped(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                add()
              }
              if (e.key === 'Escape') setAdding(false)
            }}
          />
          <button type="button" onClick={add}>
            Add
          </button>
        </div>
      )}
    </fieldset>
  )
}

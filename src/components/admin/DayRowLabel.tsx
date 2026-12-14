'use client'

import { useRowLabel } from '@payloadcms/ui'

export function DayRowLabel() {
  const { data, rowNumber } = useRowLabel<{ title?: string; altitudeM?: number }>()
  const n = (rowNumber ?? 0) + 1
  return (
    <span>
      Day {n}
      {data?.title ? ` · ${data.title}` : ''}
      {data?.altitudeM ? ` · ${data.altitudeM.toLocaleString()} m` : ''}
    </span>
  )
}

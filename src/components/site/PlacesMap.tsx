'use client'

import dynamic from 'next/dynamic'

export type MapPlace = { name: string; lat: number; lng: number; sub?: string; href?: string; active?: boolean }
export type MapRoute = { label: string; points: [number, number][] }

const Inner = dynamic(() => import('./PlacesMapInner'), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-stone" />,
})

/** Map of places (labelled pins that link) and trails (dotted routes). Space is reserved, so nothing jumps. */
export function PlacesMap({
  places,
  routes = [],
  height = 520,
  label,
  className = '',
}: {
  places: MapPlace[]
  routes?: MapRoute[]
  height?: number
  label: string
  className?: string
}) {
  return (
    <div role="region" aria-label={label} className={`relative overflow-hidden rounded-[24px] border-[1.5px] border-edge bg-stone ${className}`} style={{ height }}>
      <Inner places={places} routes={routes} height={height} />
    </div>
  )
}

'use client'

import 'leaflet/dist/leaflet.css'
import { useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import L from 'leaflet'
import type { MapPlace, MapRoute } from './PlacesMap'
import { markNavigation } from './NavMotion'

const TILE_URL = process.env.NEXT_PUBLIC_MAP_TILES || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
const TILE_ATTR =
  process.env.NEXT_PUBLIC_MAP_ATTRIBUTION || '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

type Group = { places: MapPlace[]; lat: number; lng: number }

function groupIcon(g: Group) {
  const one = g.places.length === 1
  const p = g.places[0]
  const active = g.places.some((x) => x.active)
  const countries = [...new Set(g.places.map((x) => x.sub).filter(Boolean))]
  const title = one ? p.name : g.places.map((x) => x.name).join(' · ')
  const sub = one ? p.sub : `${g.places.length} places${countries.length === 1 ? ` in ${countries[0]}` : ''}`
  return L.divIcon({
    className: 'place-pin',
    iconSize: [0, 0],
    iconAnchor: [0, 0],
    html: `<span class="place-pin__dot${active ? ' is-active' : ''}">${one ? '' : g.places.length}</span><span class="place-pin__label${active ? ' is-active' : ''}">${esc(title)}${
      sub ? `<small>${esc(sub)}</small>` : ''
    }</span>`,
  })
}

/** Merge pins whose labels would overlap at the current zoom. */
function cluster(m: L.Map, places: MapPlace[]): Group[] {
  const groups: (Group & { pt: L.Point })[] = []
  for (const p of places) {
    const pt = m.latLngToLayerPoint([p.lat, p.lng])
    const near = groups.find((g) => Math.abs(g.pt.x - pt.x) < 150 && Math.abs(g.pt.y - pt.y) < 40)
    if (near) {
      near.places.push(p)
      near.lat = near.places.reduce((a, x) => a + x.lat, 0) / near.places.length
      near.lng = near.places.reduce((a, x) => a + x.lng, 0) / near.places.length
    } else groups.push({ places: [p], lat: p.lat, lng: p.lng, pt })
  }
  return groups
}

export default function PlacesMapInner({ places, routes, height }: { places: MapPlace[]; routes: MapRoute[]; height: number }) {
  const el = useRef<HTMLDivElement>(null)
  const router = useRouter()

  useEffect(() => {
    if (!el.current) return
    const m = L.map(el.current, { scrollWheelZoom: false, worldCopyJump: true, zoomSnap: 0.25, attributionControl: true })
    L.tileLayer(TILE_URL, { attribution: TILE_ATTR, maxZoom: 15 }).addTo(m)

    const pts: L.LatLngExpression[] = []
    for (const r of routes) {
      if (r.points.length < 2) continue
      L.polyline(r.points, { color: '#4f6814', weight: 3, opacity: 0.35 }).addTo(m)
      L.polyline(r.points, { color: '#3f5410', weight: 4, opacity: 0.95, dashArray: '1 9', lineCap: 'round' })
        .bindTooltip(esc(r.label), { sticky: true, className: 'place-tip' })
        .addTo(m)
      pts.push(...r.points)
    }
    for (const p of places) pts.push([p.lat, p.lng])
    const layer = L.layerGroup().addTo(m)
    const draw = () => {
      layer.clearLayers()
      for (const g of cluster(m, places)) {
        const mk = L.marker([g.lat, g.lng], {
          icon: groupIcon(g),
          title: g.places.map((x) => x.name).join(', '),
          riseOnHover: true,
        }).addTo(layer)
        if (g.places.length > 1) {
          // Zoom in until the group separates.
          mk.on('click', () => m.fitBounds(L.latLngBounds(g.places.map((x) => [x.lat, x.lng] as [number, number])).pad(0.6), { maxZoom: 10 }))
        } else if (g.places[0].href) {
          mk.on('click', () => {
            markNavigation()
            router.push(g.places[0].href!)
          })
        }
      }
    }
    if (pts.length === 1) m.setView(pts[0], 9)
    else if (pts.length) m.fitBounds(L.latLngBounds(pts).pad(routes.length ? 0.25 : 0.35), { maxZoom: 11 })
    else m.setView([10, 0], 2)
    draw()
    m.on('zoomend', draw)
    return () => {
      m.remove()
    }
  }, [places, routes, router])

  return <div ref={el} style={{ height }} className="places-map w-full" />
}

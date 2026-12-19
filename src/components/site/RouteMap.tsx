'use client'

import 'leaflet/dist/leaflet.css'
import { useEffect, useRef } from 'react'
import L from 'leaflet'

export type MapDay = { lat: number; lng: number; title: string; n: number }

const TILE_URL = process.env.NEXT_PUBLIC_MAP_TILES || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
const TILE_ATTR =
  process.env.NEXT_PUBLIC_MAP_ATTRIBUTION || '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'

function pin(n: number, active: boolean) {
  return L.divIcon({
    className: '',
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    html: `<div style="cursor:pointer;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font:700 12px var(--font-sans);
      background:${active ? '#ee6b17' : '#faf9f4'};color:${active ? '#fff' : '#404823'};
      border:2px solid ${active ? '#fff' : '#404823'};box-shadow:0 2px 6px rgb(32 30 8 / .3);
      transform:scale(${active ? 1.18 : 1});transition:transform .2s">${n}</div>`,
  })
}

export default function RouteMap({ days, active, onSelect }: { days: MapDay[]; active: number; onSelect?: (i: number) => void }) {
  const select = useRef(onSelect)
  useEffect(() => {
    select.current = onSelect
  }, [onSelect])
  const el = useRef<HTMLDivElement>(null)
  const map = useRef<L.Map | null>(null)
  const markers = useRef<L.Marker[]>([])

  useEffect(() => {
    if (!el.current || map.current) return
    const m = L.map(el.current, { scrollWheelZoom: false, zoomControl: true, attributionControl: true })
    L.tileLayer(TILE_URL, { attribution: TILE_ATTR, maxZoom: 16 }).addTo(m)
    const latlngs = days.map((d) => [d.lat, d.lng] as [number, number])
    L.polyline(latlngs, { color: '#4f6814', weight: 4, opacity: 0.9, dashArray: '1 8', lineCap: 'round' }).addTo(m)
    L.polyline(latlngs, { color: '#4f6814', weight: 3, opacity: 0.35 }).addTo(m)
    markers.current = days.map((d, i) =>
      L.marker([d.lat, d.lng], { icon: pin(d.n, i === 0), title: `Day ${d.n}: ${d.title}`, keyboard: false })
        .on('click', () => select.current?.(i))
        .addTo(m),
    )
    m.fitBounds(L.latLngBounds(latlngs).pad(0.4))
    map.current = m
    return () => {
      m.remove()
      map.current = null
    }
  }, [days])

  useEffect(() => {
    const m = map.current
    if (!m) return
    markers.current.forEach((mk, i) => {
      mk.setIcon(pin(days[i].n, i === active))
      mk.setZIndexOffset(i === active ? 1000 : 0)
    })
    // The map stays where it is (the whole route is in view); only the highlighted pin changes.
  }, [active, days])

  return (
    <div
      ref={el}
      className="h-full w-full [&_.leaflet-tile-pane]:[filter:saturate(0.55)_sepia(0.18)_contrast(0.95)]"
      role="img"
      aria-label={`Route map with ${days.length} stops`}
    />
  )
}

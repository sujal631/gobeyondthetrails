'use client'

import { useEffect, useRef } from 'react'
import { useField } from '@payloadcms/ui'
import 'leaflet/dist/leaflet.css'

/** A map to click: sets the place's latitude and longitude together. */
export function MapPinField({ path }: { path: string }) {
  const lat = useField<number | null>({ path })
  const lng = useField<number | null>({ path: 'lng' })
  const box = useRef<HTMLDivElement>(null)
  const map = useRef<{ show: (a?: number | null, b?: number | null) => void; remove: () => void } | null>(null)
  const set = useRef((a: number | null, b: number | null) => {
    lat.setValue(a)
    lng.setValue(b)
  })
  useEffect(() => {
    set.current = (a, b) => {
      lat.setValue(a)
      lng.setValue(b)
    }
  })

  useEffect(() => {
    let gone = false
    import('leaflet').then(({ default: L }) => {
      if (gone || !box.current) return
      const m = L.map(box.current, { scrollWheelZoom: false, zoomAnimation: false, fadeAnimation: false }).setView([20, 20], 2)
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 17, attribution: '© OpenStreetMap' }).addTo(m)
      let pin: ReturnType<typeof L.circleMarker> | null = null
      let first = true
      // Shown inside a tab or panel: measure again once it has a size.
      const resize = new ResizeObserver(() => m.invalidateSize({ animate: false }))
      map.current = {
        show: (a, b) => {
          pin?.remove()
          pin = null
          if (typeof a !== 'number' || typeof b !== 'number') return
          pin = L.circleMarker([a, b], { radius: 9, color: '#fff', weight: 3, fillColor: '#b3470b', fillOpacity: 1 }).addTo(m)
          if (first) m.setView([a, b], 8, { animate: false })
          first = false
        },
        remove: () => {
          resize.disconnect()
          m.remove()
        },
      }
      m.on('click', (e) => {
        first = false
        set.current(+e.latlng.lat.toFixed(4), +e.latlng.wrap().lng.toFixed(4))
      })
      resize.observe(box.current)
      map.current.show(Number(box.current.dataset.lat) || null, Number(box.current.dataset.lng) || null)
    })
    return () => {
      gone = true
      map.current?.remove()
      map.current = null
    }
  }, [])

  useEffect(() => {
    map.current?.show(lat.value, lng.value)
  }, [lat.value, lng.value])

  const placed = typeof lat.value === 'number' && typeof lng.value === 'number'
  return (
    <div className="cv-block cv-map">
      <span className="cv-label">Pin on the map</span>
      <div ref={box} data-lat={lat.value ?? ''} data-lng={lng.value ?? ''} />
      <p className="cv-help">
        {placed ? `Pinned at ${lat.value}, ${lng.value}. Click elsewhere to move it. ` : 'Click the map to drop the pin. '}
        {placed && (
          <button type="button" onClick={() => set.current(null, null)}>
            Remove pin
          </button>
        )}
      </p>
    </div>
  )
}

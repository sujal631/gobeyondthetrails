/**
 * Which part of a photo stays in view. A computer and a phone cut very different
 * shapes out of the same picture, so a photo can be framed for each. The values
 * go on the element as variables; styles.css picks the set for the screen.
 */
type Framed = { focalX?: number | null; focalY?: number | null; zoom?: number | null; phoneX?: number | null; phoneY?: number | null; phoneZoom?: number | null }
export type Frame = { x: number; y: number; z: number }

const zoomOf = (z: number) => Math.min(2.5, Math.max(1, z))

export const desktopFrame = (m: Framed): Frame => ({ x: m.focalX ?? 50, y: m.focalY ?? 50, z: zoomOf(m.zoom ?? 1) })

export const phoneFrame = (m: Framed, desktop: Frame = desktopFrame(m)): Frame => ({
  x: m.phoneX ?? desktop.x,
  y: m.phoneY ?? desktop.y,
  z: zoomOf(m.phoneZoom ?? desktop.z),
})

export const frameVars = (d: Frame, p: Frame): Record<string, string> => ({
  '--fx': `${d.x}%`,
  '--fy': `${d.y}%`,
  '--fz': String(d.z),
  '--px': `${p.x}%`,
  '--py': `${p.y}%`,
  '--pz': String(p.z),
})

export function framing(m: Framed) {
  const d = desktopFrame(m)
  const p = phoneFrame(m, d)
  return { className: d.z > 1 || p.z > 1 ? 'framed framed-zoom' : 'framed', style: frameVars(d, p) as React.CSSProperties }
}

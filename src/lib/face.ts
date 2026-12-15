/**
 * How a profile photo sits in its circle: x and y (0–100) say which part shows,
 * z how far it is zoomed in. Belongs to the person, not the photo, so the same
 * picture is unchanged everywhere else.
 */
export type Face = { x: number; y: number; z: number }

export const MAX_ZOOM = 3

const within = (v: unknown, min: number, max: number, otherwise: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : otherwise)

export function faceOf(saved: unknown, photo?: { focalX?: number | null; focalY?: number | null } | null): Face {
  const f = (saved && typeof saved === 'object' ? saved : {}) as Partial<Face>
  return { x: within(f.x, 0, 100, photo?.focalX ?? 50), y: within(f.y, 0, 100, photo?.focalY ?? 50), z: within(f.z, 1, MAX_ZOOM, 1) }
}

/** For an image that fills a square. Looks the same at any size. */
export const faceStyle = ({ x, y, z }: Face) => ({ objectFit: 'cover' as const, objectPosition: `${x}% ${y}%`, transformOrigin: `${x}% ${y}%`, transform: `scale(${z})` })

/** The frame after the photo has been dragged by (dx, dy) pixels in a circle `side` across. */
export function dragged(face: Face, dx: number, dy: number, side: number, width: number, height: number): Face {
  const fit = side / Math.min(width, height)
  const move = (at: number, by: number, length: number) => {
    const room = side - length * fit * face.z // zero or less: how far the photo overhangs
    return room < -0.5 ? within(at + (by / room) * 100, 0, 100, at) : at
  }
  return { x: move(face.x, dx, width), y: move(face.y, dy, height), z: face.z }
}

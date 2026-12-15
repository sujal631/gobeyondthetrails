import { api } from './api'

export type Photo = {
  id: number
  url?: string | null
  filename?: string | null
  alt?: string | null
  focalX?: number | null
  focalY?: number | null
  zoom?: number | null
  phoneX?: number | null
  phoneY?: number | null
  phoneZoom?: number | null
  width?: number | null
  height?: number | null
  filesize?: number | null
  sizes?: { thumb?: { url?: string | null }; card?: { url?: string | null }; hero?: { url?: string | null } }
}

export const ACCEPT = 'image/jpeg,image/png,image/webp,image/avif,image/gif'
/** Longest side kept: enough for a full-screen cover on a large display. */
const LONGEST = 3200
const HEAVY = 4 * 1024 * 1024

const HEIC_HELP =
  'is an iPhone HEIC photo, which web browsers cannot show. On a Mac, open it in Preview and choose File → Export → JPEG. On the iPhone, Settings → Camera → Formats → Most Compatible makes new photos JPEG.'

/** Makes a picked file ready for the web: refuses what can't be shown, shrinks what is needlessly large. */
async function prepare(file: File): Promise<File> {
  if (/\.(heic|heif)$/i.test(file.name) || /hei[cf]/i.test(file.type)) throw new Error(`“${file.name}” ${HEIC_HELP}`)
  if (!file.type.startsWith('image/')) throw new Error(`“${file.name}” is not a photo.`)
  // Animations would lose their movement.
  if (file.type === 'image/gif') return file
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => null)
  if (!bitmap) throw new Error(`“${file.name}” could not be opened. Is it a complete photo file?`)
  const scale = Math.min(1, LONGEST / Math.max(bitmap.width, bitmap.height))
  if (scale === 1 && file.size <= HEAVY) return file
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', 0.88))
  return blob ? new File([blob], file.name.replace(/\.[a-z0-9]+$/i, '') + '.jpg', { type: 'image/jpeg' }) : file
}

export async function uploadPhoto(file: File, alt = ''): Promise<Photo> {
  const form = new FormData()
  form.append('file', await prepare(file))
  form.append('_payload', JSON.stringify({ alt }))
  return (await api('/api/media', { method: 'POST', body: form })).doc
}

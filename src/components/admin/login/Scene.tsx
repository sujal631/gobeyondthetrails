/* eslint-disable @next/next/no-img-element */
import { bricolage as display, caveat as hand } from '@/lib/fonts'
import Link from 'next/link'
import type { Payload, ServerProps } from 'payload'
import { PrayerFlags } from '@/components/site/PrayerFlags'
import { desktopFrame, frameVars, phoneFrame } from '@/lib/framing'
import { asMedia, mediaUrl } from '@/lib/format'
import type { Media } from '@/payload-types'
import { Greeting } from './Greeting'

/** Seconds each photo is on screen. */
const HOLD = 7

type Slide = { id: number; src: string; frame: React.CSSProperties; name: string }

/** The site's cover, then photos from the trips and places visitors can already see. */
async function slides(payload: Payload, hero: unknown): Promise<Slide[]> {
  const [trips, places] = await Promise.all([
    payload.find({ collection: 'trips', where: { _status: { equals: 'published' } }, depth: 1, limit: 6, sort: 'startDate', select: { title: true, heroImage: true } }),
    payload.find({ collection: 'destinations', where: { hidden: { not_equals: true } }, depth: 1, limit: 6, sort: 'name', select: { name: true, heroImage: true } }),
  ])
  const all = [{ photo: hero, name: '' }, ...places.docs.map((d) => ({ photo: d.heroImage, name: d.name })), ...trips.docs.map((t) => ({ photo: t.heroImage, name: t.title }))]
  const seen = new Set<number>()
  return all.flatMap(({ photo, name }) => {
    const media = asMedia(photo) as Media | null
    const src = mediaUrl(photo as Media, 'hero')
    if (!media || !src || seen.has(media.id) || seen.size >= 4) return []
    seen.add(media.id)
    return [{ id: media.id, src, name, frame: frameVars(desktopFrame(media), phoneFrame(media)) as React.CSSProperties }]
  })
}

/** Negative start for the first photo, so it is already there when the page opens. */
const delay = (i: number) => `${i * HOLD - HOLD / 4}s`

/** Cross-fade and a slow drift, timed for however many photos there are. */
function motion(n: number) {
  if (n < 2) return ''
  const share = 100 / n
  const fade = share / 4
  return `@media (prefers-reduced-motion: no-preference) {
    @keyframes gb-show { 0% { opacity: 0 } ${fade}% { opacity: 1 } ${share}% { opacity: 1 } ${share + fade}%, 100% { opacity: 0 } }
    @keyframes gb-drift { from { scale: 1 } ${share + fade}%, to { scale: 1.09 } }
    .gb-slide { animation: gb-show ${n * HOLD}s linear infinite both }
    .gb-slide img { animation: gb-drift ${n * HOLD}s linear infinite both }
  }`
}

const STARS = [[8, 9, 0], [21, 17, 1.2], [34, 6, 2.1], [47, 22, 0.6], [62, 11, 1.7], [74, 19, 0.3], [86, 7, 2.6], [93, 24, 1], [15, 29, 1.9], [56, 4, 0.9], [80, 31, 2.3], [4, 21, 1.5]]

/** A hand-cut dawn behind the form. The sun climbs as you sign in. */
function Land() {
  return (
    <div className="gb-land" aria-hidden>
      {STARS.map(([x, y, d]) => (
        <i key={`${x}-${y}`} className="gb-star" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${d}s` }} />
      ))}
      <div className="gb-dawn">
        <span className="gb-rising" />
        <svg viewBox="0 0 600 260" preserveAspectRatio="none">
          <path className="gb-ridge-far" d="M0 176 L62 128 L104 150 L188 74 L236 118 L268 104 L344 160 L420 96 L468 128 L534 86 L600 134 L600 260 L0 260 Z" />
          <path className="gb-ridge-mid" d="M0 204 L58 178 L126 196 L214 132 L262 168 L330 126 L360 150 L452 204 L516 170 L600 196 L600 260 L0 260 Z" />
          <path className="gb-snow" d="M306 143 L330 126 L346 139 L336 137 L329 145 L320 137 Z" />
          <path className="gb-ridge-near" d="M0 232 L96 214 L172 234 L262 222 L352 242 L444 218 L528 236 L600 222 L600 260 L0 260 Z" />
          <path className="gb-trail" d="M118 258 C 190 240, 128 214, 220 208 S 236 182, 286 178 S 292 152, 330 128" />
          <circle className="gb-summit" cx="330" cy="126" r="5" />
        </svg>
      </div>
    </div>
  )
}

/** The sign-in page: the site's photos, flags and headline beside a mountain dawn. */
export async function Scene({ payload }: ServerProps) {
  const settings = await payload.findGlobal({ slug: 'settings', depth: 1 })
  const photos = await slides(payload, settings.heroImage)
  return (
    <>
      <style>{motion(photos.length)}</style>
      <div className="gb-scene">
        {photos.map((p, i) => (
          <div key={p.id} className="gb-slide" style={{ animationDelay: delay(i) }}>
            <img src={p.src} alt="" style={{ ...p.frame, animationDelay: delay(i) }} />
            {p.name && <span className={`gb-where ${hand.className}`}>{p.name}</span>}
          </div>
        ))}
        <div className="gb-flags" aria-hidden>
          <PrayerFlags onPhoto count={10} sag={16} className="gb-flags-small" />
          <PrayerFlags onPhoto count={18} sag={30} className="gb-flags-large" />
        </div>
        {/* No prefetch: the site is a different root layout (always a full page load), and
            prefetching it preloaded the site's whole stylesheet here, unused. */}
        <Link href="/" prefetch={false} className="gb-home">
          ← {settings.siteName}
        </Link>
        <div className="gb-words">
          <p className={`gb-head ${display.className}`}>{settings.heroHeadline || 'Walk further than the map.'}</p>
        </div>
      </div>
      <Land />
      <Greeting className={hand.className} />
    </>
  )
}

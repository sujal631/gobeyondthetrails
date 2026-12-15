/* eslint-disable @next/next/no-img-element */
import { Bricolage_Grotesque, Caveat } from 'next/font/google'
import Link from 'next/link'
import type { ServerProps } from 'payload'
import { PrayerFlags } from '@/components/site/PrayerFlags'
import { Sun } from '@/components/site/Symbols'
import { desktopFrame, frameVars, phoneFrame } from '@/lib/framing'
import { asMedia, mediaUrl } from '@/lib/format'

const display = Bricolage_Grotesque({ subsets: ['latin'], display: 'swap' })
const hand = Caveat({ subsets: ['latin'], weight: '600', display: 'swap' })

/** The sign-in page opens on the same cover as the site: photo, flags and headline. */
export async function Scene({ payload }: ServerProps) {
  const settings = await payload.findGlobal({ slug: 'settings', depth: 1 })
  const media = asMedia(settings.heroImage)
  const src = mediaUrl(settings.heroImage, 'hero')
  const frame = media ? frameVars(desktopFrame(media), phoneFrame(media)) : undefined
  return (
    <div className="gb-scene">
      {src && <img src={src} alt="" style={frame as React.CSSProperties} />}
      <div className="gb-flags" aria-hidden>
        <PrayerFlags onPhoto count={10} sag={16} className="gb-flags-small" />
        <PrayerFlags onPhoto count={18} sag={30} className="gb-flags-large" />
      </div>
      <Link href="/" className="gb-home">
        ← {settings.siteName}
      </Link>
      <div className="gb-words">
        <Sun className="gb-sun" />
        <p className={`gb-head ${display.className}`}>{settings.heroHeadline || 'Walk further than the map.'}</p>
        <p className={`gb-hand ${hand.className}`}>welcome back to your trail</p>
      </div>
    </div>
  )
}

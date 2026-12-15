import type { Metadata, Viewport } from 'next'
import { Bricolage_Grotesque, Caveat, DM_Sans } from 'next/font/google'
import { Header } from '@/components/site/Header'
import { Footer } from '@/components/site/Footer'
import { Suspense } from 'react'
import { RevealBoot } from '@/components/site/Reveal'
import { NavMotion } from '@/components/site/NavMotion'
import { themeBootScript } from '@/lib/themeBoot'
import { getCopy, getSettings, siteUrl } from '@/lib/payload'
import { socialLinks } from '@/components/site/Brand'
import { EditButton } from '@/components/site/EditButton'
import { spacingCss } from '@/lib/spacing'
import { VisitPing } from '@/components/site/VisitPing'
import './styles.css'

const bricolage = Bricolage_Grotesque({
  subsets: ['latin'],
  variable: '--font-bricolage',
  axes: ['wdth', 'opsz'],
  display: 'swap',
})
const dm = DM_Sans({ subsets: ['latin'], variable: '--font-dm', display: 'swap' })
const caveat = Caveat({ subsets: ['latin'], variable: '--font-caveat', weight: ['500', '600'], display: 'swap' })

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings()
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: s.tagline ? `${s.siteName} — ${s.tagline}` : s.siteName, template: `%s · ${s.siteName}` },
    description: s.heroSub ?? s.tagline ?? undefined,
    openGraph: { siteName: s.siteName, type: 'website' },
  }
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f5f3ec' },
    { media: '(prefers-color-scheme: dark)', color: '#12150c' },
  ],
  width: 'device-width',
  initialScale: 1,
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const s = await getSettings()
  const copy = await getCopy()
  return (
    <html lang="en" suppressHydrationWarning className={`${bricolage.variable} ${dm.variable} ${caveat.variable}`}>
      <body className="min-h-dvh bg-paper text-ink">
        {/*
          Sets light/dark before anything is drawn. Keep it here, not in <head>: there,
          React fails to match it on a slow connection, rebuilds the page and loses the theme.
        */}
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
        {/* Section spacing chosen in the Studio (validated numbers only). */}
        <style id="site-spacing" dangerouslySetInnerHTML={{ __html: spacingCss(s.spacing) }} />
        <RevealBoot />
        <Suspense fallback={null}>
          <NavMotion />
        </Suspense>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] btn btn-light"
        >
          Skip to content
        </a>
        <Header siteName={s.siteName} socials={socialLinks(s.socials)} />
        <main id="main">{children}</main>
        <Footer settings={s} copy={copy.footer} />
        <EditButton />
        <VisitPing />
      </body>
    </html>
  )
}

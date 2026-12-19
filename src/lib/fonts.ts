import { Bricolage_Grotesque, Caveat, DM_Sans } from 'next/font/google'

/**
 * The site's three faces, declared once. The public site and the Studio's sign-in
 * page share these exact files; a second declaration with different options made
 * extra font files that every public page preloaded and never used.
 */
export const bricolage = Bricolage_Grotesque({
  subsets: ['latin'],
  variable: '--font-bricolage',
  axes: ['wdth', 'opsz'],
  display: 'swap',
})
export const dm = DM_Sans({ subsets: ['latin'], variable: '--font-dm', display: 'swap' })
export const caveat = Caveat({ subsets: ['latin'], variable: '--font-caveat', weight: ['500', '600'], display: 'swap' })

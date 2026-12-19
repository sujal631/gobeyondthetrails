import { useId } from 'react'
import { brands, type Brand } from './brands'

/* ------------------------------------------------------------------ */
/* Logo — a cut-paper peak with the trail carved through it, carrying  */
/* on past the summit towards the sun: "beyond the trails".            */

export function LogoMark({ className = '', sun = '#ee6b17' }: { className?: string; sun?: string }) {
  const id = useId().replace(/:/g, '')
  return (
    <svg viewBox="0 0 60 44" className={className} aria-hidden>
      <defs>
        <mask id={`trail-${id}`} maskUnits="userSpaceOnUse" x="0" y="0" width="60" height="44">
          <rect width="60" height="44" fill="#fff" />
          <path
            d="M9 44 C15 38 23 38 24 32 S29 23 33 12"
            fill="none"
            stroke="#000"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeDasharray="3.2 3.4"
          />
        </mask>
      </defs>
      <path
        mask={`url(#trail-${id})`}
        fill="currentColor"
        fillRule="evenodd"
        d="M1 43 L19 15.5 L24.5 23.5 L33 9.5 L56 43 Z M29.6 15 L33 9.5 L37.2 16.4 L34.3 14.6 L32.4 17.6 L31 15.3 Z"
      />
      <path
        d="M33 9.5 C36.5 5.8 40.5 4.6 45 4.8"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeDasharray="0.1 5.2"
      />
      <circle cx="51.5" cy="5" r="4" fill={sun} />
    </svg>
  )
}

/** Mark + wordmark. The name comes from Site settings, so a rename never needs code. */
export function Logo({ name, className = '', markClassName = 'h-7 w-auto' }: { name: string; className?: string; markClassName?: string }) {
  return (
    // The mountain's base sits on the name's baseline (one line through the lockup). The
    // drawing stops ~1/22 short of its box, so the mark drops by that much.
    <span className={`inline-flex items-baseline gap-2.5 ${className}`}>
      <LogoMark className={`${markClassName} translate-y-[4.6%]`} />
      <span className="display whitespace-nowrap text-[1.3rem] leading-none tracking-tight">{name}</span>
    </span>
  )
}

/* ------------------------------------------------------------------ */
/* Arrows — one hand-cut family used everywhere instead of icon-font    */
/* arrows. Slightly tapered shaft, notched head.                        */

type Dir = 'right' | 'left' | 'up' | 'up-right' | 'down'
const rot: Record<Dir, number> = { right: 0, left: 180, up: -90, 'up-right': -45, down: 90 }

export function Arrow({ dir = 'right', className = 'h-5 w-5' }: { dir?: Dir; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        transform={`rotate(${rot[dir]} 12 12)`}
        fill="currentColor"
        d="M3.4 10.8 L14.6 10.35 L12.7 6.1 C12.45 5.45 13.05 5.05 13.6 5.45 L20.9 11.35 C21.35 11.72 21.35 12.3 20.9 12.66 L13.6 18.55 C13.05 18.95 12.45 18.55 12.7 17.9 L14.6 13.65 L3.4 13.2 C2.55 13.15 2.55 10.85 3.4 10.8 Z"
      />
    </svg>
  )
}

/* ------------------------------------------------------------------ */
/* Hiker in a sun hat with an unfolded map, mid-stride. Used for previous/next: the  */
/* walker faces the way you'll go.                                     */

export function Hiker({ dir = 'right', className = 'h-8 w-8' }: { dir?: 'left' | 'right'; className?: string }) {
  const stroke = { stroke: 'currentColor', fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  return (
    <svg viewBox="0 0 32 32" className={className} fill="currentColor" aria-hidden>
      <g transform={dir === 'left' ? 'translate(32 0) scale(-1 1)' : undefined}>
        <g transform="rotate(9 15 19)">
          {/* head under a wide-brim trekking hat */}
          <circle cx="16.4" cy="5" r="2.6" />
          <path d="M14 3.4 C14 1.4 15.1 0.5 16.5 0.5 C17.9 0.5 19 1.4 19 3.4 Z" />
          <path d="M12.2 3.3 L20.9 3.3 C21.5 3.3 21.5 4.4 20.9 4.4 L12.2 4.4 C11.6 4.4 11.6 3.3 12.2 3.3 Z" />
          <path d="M9.4 9.2 C9.4 7.6 10.6 6.6 12 6.8 L13.8 7.2 L13.4 17.8 L10.6 17.8 C9.9 17.8 9.4 17.3 9.4 16.6 Z" />
          <path d="M13.2 8.6 C15 7.6 17.2 7.8 18.6 9 L17.9 19.4 L13.4 19.4 Z" />
          <path d="M17.6 10.4 L21.6 12" strokeWidth="2.5" {...stroke} />
          <path d="M20.4 8.4 L22.9 9.3 L22.9 15.9 L20.4 15 Z" />
          <path d="M23.5 9.3 L26 8.4 L26 15 L23.5 15.9 Z" />
          <path d="M26.6 8.4 L29.1 9.3 L29.1 15.9 L26.6 15 Z" />
        </g>
        <g className="hiker-legs">
          <path d="M17.2 18.6 L19.8 23.8 L21.2 29" strokeWidth="3" {...stroke} />
          <path d="M14.8 18.8 L13.6 24.2 L9.6 28.4" strokeWidth="3" {...stroke} />
          <path d="M20.6 29.4 L23.6 29.4" strokeWidth="2.3" {...stroke} />
          <path d="M8.2 28 L10.6 29.4" strokeWidth="2.3" {...stroke} />
        </g>
      </g>
    </svg>
  )
}

/* ------------------------------------------------------------------ */
/* Social links. The icon is chosen from the link's domain, so a        */
/* Facebook link pasted into the "Instagram" box still shows Facebook. */

export type SocialLink = { url: string; brand: Brand | null; label: string }

export function safeHttpsUrl(v: unknown): string | null {
  if (typeof v !== 'string' || !v.trim()) return null
  try {
    const u = new URL(v.trim())
    return u.protocol === 'https:' ? u.toString() : null
  } catch {
    return null
  }
}

export function brandFor(url: string): Brand | null {
  const host = new URL(url).hostname.replace(/^(www|m|web)\./, '')
  for (const [k, b] of Object.entries(brands) as [Brand, (typeof brands)[Brand]][]) {
    if (b.hosts.some((h) => host === h || host.endsWith(`.${h}`))) return k
  }
  return null
}

export function socialLinks(socials: Record<string, unknown> | null | undefined): SocialLink[] {
  const seen = new Set<string>()
  const out: SocialLink[] = []
  for (const [key, raw] of Object.entries(socials ?? {})) {
    if (key === 'id') continue
    const url = safeHttpsUrl(raw)
    if (!url || seen.has(url)) continue
    seen.add(url)
    const brand = brandFor(url)
    out.push({ url, brand, label: brand ? brands[brand].title : new URL(url).hostname })
  }
  return out
}

export function BrandIcon({ brand, className = 'h-5 w-5' }: { brand: Brand | null; className?: string }) {
  if (!brand) {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden fill="currentColor">
      <path d={brands[brand].path} />
    </svg>
  )
}

export function SocialIcons({
  links,
  className = '',
  itemClassName = '',
}: {
  links: SocialLink[]
  className?: string
  itemClassName?: string
}) {
  if (!links.length) return null
  return (
    <ul className={`flex flex-wrap gap-2 ${className}`}>
      {links.map((l) => (
        <li key={l.url}>
          <a
            href={l.url}
            target="_blank"
            rel="me noopener noreferrer"
            aria-label={`${l.label} (opens in a new tab)`}
            title={l.label}
            className={`grid h-11 w-11 place-items-center rounded-[14px] transition-[background-color,color,transform] duration-200 ease-[var(--ease-expo)] hover:-translate-y-0.5 ${itemClassName}`}
          >
            <BrandIcon brand={l.brand} />
          </a>
        </li>
      ))}
    </ul>
  )
}

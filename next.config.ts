import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'

const isDev = process.env.NODE_ENV !== 'production'
// Only for trying the built site from a phone on the home network, which has no HTTPS. Never set it on a host.
const httpsOnly = !isDev && process.env.LAN_TEST !== '1'

// Map tiles come from OpenStreetMap unless NEXT_PUBLIC_MAP_TILES points elsewhere.
const tileOrigin = (() => {
  try {
    return new URL((process.env.NEXT_PUBLIC_MAP_TILES || 'https://tile.openstreetmap.org/').replace(/\{[a-z]\}/g, 'a')).origin
  } catch {
    return 'https://tile.openstreetmap.org'
  }
})()

/**
 * Content-Security-Policy. Scripts only from this site; no plugins; the page
 * cannot be framed by other sites; forms may only post here or to Stripe Checkout.
 * ('unsafe-inline' scripts are needed by Next.js hydration without per-request nonces.)
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: https:`,
  "font-src 'self' data:",
  `connect-src 'self'${isDev ? ' ws: wss:' : ''} ${tileOrigin}`,
  "media-src 'self' https:",
  "worker-src 'self' blob:",
  "frame-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self' https://checkout.stripe.com",
  "frame-ancestors 'self'",
  ...(httpsOnly ? ['upgrade-insecure-requests'] : []),
].join('; ')

const securityHeaders = [
  { key: 'Content-Security-Policy', value: csp },
  // Browsers must use HTTPS for two years (TLS — on Netlify with hybrid post-quantum key exchange).
  ...(httpsOnly ? [{ key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' }] : []),
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  // No `browsing-topics`: Chrome retired the Topics API and logs an error for the unknown feature.
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  { key: 'X-DNS-Prefetch-Control', value: 'on' },
]

const __filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(__filename)

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // The round "N" that covers a corner of the screen while developing.
  devIndicators: false,
  // Old addresses that were live and may have been shared.
  async redirects() {
    return [
      {
        source: '/journal/crossing-thorong-la-my-annapurna-circuit-notes',
        destination: '/journal/chasing-stars-beneath-annapurna',
        permanent: true,
      },
    ]
  },
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }]
  },
  images: {
    localPatterns: [
      {
        pathname: '/api/media/file/**',
      },
    ],
  },
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }

    return webpackConfig
  },
  turbopack: {
    root: path.resolve(dirname),
  },
}

export default withPayload(nextConfig, { devBundleServerPackages: false })

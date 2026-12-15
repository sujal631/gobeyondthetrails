import { sqliteAdapter } from '@payloadcms/db-sqlite'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { s3Storage } from '@payloadcms/storage-s3'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

import { Users } from './collections/Users'
import { Media } from './collections/Media'
import { Posts } from './collections/Posts'
import { Trips } from './collections/Trips'
import { Destinations } from './collections/Destinations'
import { Bookings } from './collections/Bookings'
import { Inquiries } from './collections/Inquiries'
import { Subscribers } from './collections/Subscribers'
import { Visits } from './collections/Visits'
import { Settings } from './globals/Settings'
import { Copy } from './globals/Copy'
import { stripeWebhook } from './endpoints/stripeWebhook'
import { visit } from './endpoints/visit'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

// Media goes to S3-compatible storage (e.g. Cloudflare R2) when configured —
// required on Netlify, whose filesystem does not persist uploads.
const useS3 = Boolean(process.env.S3_BUCKET)

// The secret signs every Studio login (HMAC-SHA256). 32+ random bytes keeps it
// strong even against quantum attacks (Grover's algorithm halves the effective
// strength, so a 256-bit key still gives 128-bit security).
const secret = process.env.PAYLOAD_SECRET || ''
if (process.env.NODE_ENV === 'production' && secret.length < 32 && process.env.NEXT_PHASE !== 'phase-production-build') {
  throw new Error('PAYLOAD_SECRET must be at least 32 characters. Generate one with: openssl rand -hex 32')
}

export default buildConfig({
  serverURL: process.env.NEXT_PUBLIC_SERVER_URL || '',
  admin: {
    user: Users.slug,
    importMap: { baseDir: path.resolve(dirname) },
    meta: { titleSuffix: ' · Behind The Trails' },
    avatar: { Component: '@/components/admin/studio/Avatar#Avatar' },
    components: {
      // The Studio: our own home screen, header tools and sidebar links.
      views: {
        dashboard: { Component: '@/components/admin/studio/Dashboard#Dashboard' },
        editSite: { Component: '@/components/admin/studio/EditSite#EditSite', path: '/edit-site' },
      },
      actions: ['@/components/admin/studio/HeaderActions#HeaderActions'],
      // Sign-in: the site's own cover, and an eye on every password box.
      beforeLogin: ['@/components/admin/login/Scene#Scene'],
      providers: ['@/components/admin/login/PasswordEyes#PasswordEyes'],
      beforeNavLinks: ['@/components/admin/studio/NavHome#NavHome'],
      graphics: {
        Icon: '@/components/admin/studio/Brand#Icon',
        Logo: '@/components/admin/studio/Brand#Logo',
      },
    },
  },
  collections: [Posts, Trips, Destinations, Media, Bookings, Inquiries, Subscribers, Users, Visits],
  globals: [Settings, Copy],
  endpoints: [stripeWebhook, visit],
  editor: lexicalEditor(),
  secret,
  // The site and Studio only use the REST API; GraphQL would expose a second,
  // introspectable copy of the whole schema for no benefit.
  graphQL: { disable: true },
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
  db: sqliteAdapter({
    // Local dev auto-syncs the schema. Production runs `npm run migrate` before each build (netlify.toml).
    client: {
      // Local: file:./go-beyond-the-trails.db  ·  Production: a Turso/libSQL URL + token
      url: process.env.DATABASE_URL || '',
      authToken: process.env.DATABASE_AUTH_TOKEN,
    },
  }),
  sharp,
  plugins: [
    s3Storage({
      enabled: useS3,
      // The database must have the same columns with and without cloud storage,
      // or a migration made on this computer is missing one on the live site.
      alwaysInsertFields: true,
      collections: { media: true },
      bucket: process.env.S3_BUCKET || '',
      config: {
        endpoint: process.env.S3_ENDPOINT,
        region: process.env.S3_REGION || 'auto',
        credentials: {
          accessKeyId: process.env.S3_ACCESS_KEY_ID || '',
          secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || '',
        },
        forcePathStyle: true,
      },
    }),
  ],
})

import { randomBytes } from 'crypto'
import path from 'path'
import type { CollectionConfig } from 'payload'
import { revalidateAfterChange } from '../lib/revalidate'
import { loggedIn } from '../fields/slug'

export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: 'Photo', plural: 'Photos' },
  admin: {
    group: 'Library',
    components: { views: { list: { Component: '@/components/admin/board/boards#PhotosBoard' } } },
    description: 'Your photos. Upload real trip photos here — the AI writer can describe them for you.',
  },
  access: {
    read: () => true,
    create: loggedIn,
    update: loggedIn,
    delete: loggedIn,
  },
  hooks: {
    // Photos are cached for a long time (below), so a file name is never used twice:
    // a new "IMG_1.jpg" must not show the deleted one's picture.
    beforeOperation: [
      ({ args, operation, req }) => {
        if (req.file && (operation === 'create' || operation === 'update')) {
          const ext = path.extname(req.file.name)
          req.file.name = `${path.basename(req.file.name, ext)}-${randomBytes(3).toString('hex')}${ext}`
        }
        return args
      },
    ],
    afterChange: revalidateAfterChange(),
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      admin: { description: 'Describes the photo for screen readers and Google. The AI writer can fill this in.' },
    },
    { name: 'caption', type: 'text' },
    {
      name: 'zoom',
      type: 'number',
      min: 1,
      max: 2.5,
      defaultValue: 1,
      admin: { description: 'How far the photo is zoomed inside its frame. Easiest to set in Studio → Edit my site.', step: 0.05 },
    },
    // How phones frame the photo. Empty: the same as on a computer. Set in Studio → Edit my site.
    { name: 'phoneX', type: 'number', min: 0, max: 100, admin: { hidden: true } },
    { name: 'phoneY', type: 'number', min: 0, max: 100, admin: { hidden: true } },
    { name: 'phoneZoom', type: 'number', min: 1, max: 2.5, admin: { hidden: true } },
    {
      name: 'location',
      type: 'text',
      admin: { description: 'Where was this taken? e.g. "Thorong La, Nepal"' },
    },
    { name: 'credit', type: 'text', admin: { description: 'Photographer, if not you.' } },
    {
      name: 'isIllustration',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        description:
          'Tick for AI-generated or illustrated art. Readers are never shown these as real trip photos.',
      },
    },
  ],
  upload: {
    // HEIC is left out on purpose: browsers cannot display it, so it would upload and never be seen.
    staticDir: path.resolve(process.cwd(), 'media'),
    // Photos only. SVG is excluded on purpose: an uploaded SVG can carry script and
    // would be served from this site's own domain.
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif'],
    focalPoint: true,
    // Without this every view fetched the photo from storage again, a second or two each.
    // A week in the visitor's browser, a year on Netlify's network.
    modifyResponseHeaders: ({ headers }) => {
      headers.set('Cache-Control', 'public, max-age=604800, stale-while-revalidate=31536000')
      headers.set('Netlify-CDN-Cache-Control', 'public, durable, max-age=31536000')
      return headers
    },
    imageSizes: [
      { name: 'thumb', width: 480, height: 360, position: 'centre' },
      { name: 'card', width: 900 },
      { name: 'hero', width: 2200 },
    ],
    adminThumbnail: 'thumb',
  },
}

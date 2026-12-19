import { ValidationError, type CollectionConfig } from 'payload'
import { prayerFlagsField } from '../fields/prayerFlags'
import { publishedOrLoggedIn, loggedIn, slugField } from '../fields/slug'
import { revalidateAfterChange, revalidateAfterDelete } from '../lib/revalidate'
import { difficultyOptions, itineraryField } from '../fields/itinerary'
import { regionField } from '../fields/region'
import { aiDraftEndpoint, aiPolishEndpoint, structureEndpoint } from '../ai/endpoints'

/** All text in a Lexical document, joined, so a marker split across formatting is still found. */
const plainText = (node: unknown): string => {
  if (!node || typeof node !== 'object') return ''
  const n = node as { text?: unknown; root?: unknown; children?: unknown[] }
  let out = typeof n.text === 'string' ? n.text : ''
  if (n.root) out += plainText(n.root)
  if (Array.isArray(n.children)) out += n.children.map(plainText).join('')
  return out
}

export const Posts: CollectionConfig = {
  slug: 'posts',
  labels: { singular: 'Story', plural: 'Journals' },
  admin: {
    useAsTitle: 'title',
    components: { views: { list: { Component: '@/components/admin/board/boards#PostsBoard' } } },
    group: 'Write',
    defaultColumns: ['title', 'kind', 'region', '_status', 'updatedAt'],
    description: 'Stories, trek guides and itineraries. Use the AI writer in the sidebar to draft from photos + notes.',
    preview: (doc) => `${process.env.NEXT_PUBLIC_SERVER_URL || ''}/journal/${doc?.slug ?? ''}?preview=1`,
  },
  versions: { drafts: { autosave: { interval: 2000 } }, maxPerDoc: 30 },
  access: {
    read: publishedOrLoggedIn,
    create: loggedIn,
    update: loggedIn,
    delete: loggedIn,
  },
  endpoints: [aiDraftEndpoint, aiPolishEndpoint, structureEndpoint('posts')],
  hooks: {
    beforeChange: [
      ({ data, originalDoc }) => {
        // Never let an unchecked AI draft go live. Check the stored content too: a
        // publish request may send only `_status` without the body.
        if (data?._status === 'published') {
          const n = (plainText(data.content ?? originalDoc?.content).match(/\[\[\s*CHECK/gi) ?? []).length
          if (n > 0) {
            throw new ValidationError({
              errors: [
                {
                  path: 'content',
                  message: `Resolve the ${n} [[CHECK: …]] marker${n === 1 ? '' : 's'} in the story before publishing.`,
                },
              ],
            })
          }
        }
        return data
      },
    ],
    afterChange: revalidateAfterChange(),
    afterDelete: revalidateAfterDelete(),
  },
  fields: [
    { name: 'heroImage', type: 'upload', relationTo: 'media', admin: { components: { Field: { path: '@/components/admin/canvas/Photos#Cover' } } } },
    { name: 'title', type: 'text', required: true, admin: { components: { Field: { path: '@/components/admin/canvas/Text#Title', clientProps: { placeholder: 'Title your story' } } } } },
    {
      name: 'excerpt',
      type: 'textarea',
      admin: { components: { Field: { path: '@/components/admin/canvas/Text#Prose', clientProps: { look: 'lead', placeholder: 'One or two sentences shown on cards and in Google' } } } },
    },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Write',
          fields: [
            {
              name: 'handNote',
              label: 'Handwritten aside',
              type: 'text',
              maxLength: 60,
              admin: { components: { Field: { path: '@/components/admin/canvas/Text#Prose', clientProps: { look: 'hand', placeholder: 'A little handwritten aside, e.g. worth every blister!' } } } },
            },
            { name: 'content', type: 'richText', label: 'Story', admin: { className: 'cv-writing' } },
            {
              name: 'gallery',
              type: 'upload',
              relationTo: 'media',
              hasMany: true,
              admin: { components: { Field: { path: '@/components/admin/canvas/Photos#Gallery', clientProps: { label: 'Photos from this trip', help: 'The AI writer looks at these. Drag to put them in order.' } } } },
            },
          ],
        },
        {
          label: 'The trek',
          fields: [
            {
              type: 'row',
              admin: { className: 'cv-facts' },
              fields: [
                { name: 'country', type: 'text', admin: { components: { Field: { path: '@/components/admin/canvas/Text#Line', clientProps: { label: 'Country', placeholder: 'e.g. Peru' } } } } },
                { name: 'destination', type: 'relationship', relationTo: 'destinations', admin: { components: { Field: { path: '@/components/admin/canvas/Choices#Pick', clientProps: { label: 'Place on your site', collection: 'destinations', titleField: 'name' } } } } },
                {
                  name: 'relatedTrip',
                  type: 'relationship',
                  relationTo: 'trips',
                  admin: { components: { Field: { path: '@/components/admin/canvas/Choices#Pick', clientProps: { label: 'Trip to offer at the end', collection: 'trips' } } } },
                },
              ],
            },
            regionField,
            { name: 'difficulty', type: 'select', options: difficultyOptions, admin: { components: { Field: { path: '@/components/admin/canvas/Choices#Chips', clientProps: { label: 'How hard is it?' } } } } },
            itineraryField('Day by day. Add altitudes for the elevation graphic and lat/lng for the map.'),
          ],
        },
        {
          label: 'Notes for AI',
          fields: [
            {
              name: 'rawNotes',
              label: 'Your rough notes',
              type: 'textarea',
              // Private working notes: never exposed through the public API.
              access: { read: loggedIn },
              admin: { components: { Field: { path: '@/components/admin/canvas/Text#Prose', clientProps: { label: 'Your rough notes (only you see these)', placeholder: 'Bullet points, voice-memo transcripts, any language, any grammar. The AI writer uses this plus your photos and days.' } } } },
            },
            {
              name: 'social',
              type: 'group',
              access: { read: loggedIn },
              admin: { description: 'Filled in by the AI writer. Copy-paste to socials.' },
              fields: [
                { name: 'instagram', type: 'textarea', admin: { components: { Field: { path: '@/components/admin/canvas/Text#Prose', clientProps: { label: 'Instagram caption' } } } } },
                { name: 'pinterest', type: 'textarea', admin: { components: { Field: { path: '@/components/admin/canvas/Text#Prose', clientProps: { label: 'Pinterest description' } } } } },
              ],
            },
          ],
        },
        {
          label: 'Google',
          fields: [
            { name: 'metaTitle', type: 'text', maxLength: 70, admin: { components: { Field: { path: '@/components/admin/canvas/Text#SearchPreview' } } } },
            { name: 'metaDescription', type: 'textarea', maxLength: 170, admin: { components: { Field: { path: '@/components/admin/canvas/Text#Nothing' } } } },
          ],
        },
      ],
    },
    {
      name: 'kind',
      type: 'select',
      defaultValue: 'story',
      required: true,
      options: [
        { label: 'Story', value: 'story' },
        { label: 'Trek guide', value: 'guide' },
        { label: 'Itinerary', value: 'itinerary' },
        { label: 'Gear', value: 'gear' },
      ],
      admin: { position: 'sidebar', components: { Field: { path: '@/components/admin/canvas/Choices#Chips', clientProps: { label: 'What is it?' } } } },
    },
    {
      name: 'aiWriter',
      type: 'ui',
      admin: {
        position: 'sidebar',
        components: { Field: '@/components/admin/AiWriter#AiWriter' },
      },
    },
    { name: 'structureCheck', type: 'ui', admin: { position: 'sidebar', components: { Field: '@/components/admin/StructureCheck#StructureCheck' } } },
    slugField('title', '/journal/'),
    {
      name: 'publishedAt',
      type: 'date',
      admin: { position: 'sidebar' },
      hooks: {
        beforeChange: [
          ({ value, siblingData }) =>
            value ?? (siblingData?._status === 'published' ? new Date().toISOString() : value),
        ],
      },
    },
    { name: 'featured', type: 'checkbox', admin: { position: 'sidebar', components: { Field: { path: '@/components/admin/canvas/Choices#Toggle', clientProps: { label: 'Feature this story', help: 'Give it the big spot' } } } } },
    prayerFlagsField,
  ],
}

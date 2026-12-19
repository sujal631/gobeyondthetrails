import type { CollectionConfig } from 'payload'
import { polishEndpoint, structureEndpoint } from '../ai/endpoints'
import { prayerFlagsField } from '../fields/prayerFlags'
import { revalidateAfterChange, revalidateAfterDelete } from '../lib/revalidate'
import { loggedIn, slugField } from '../fields/slug'
import { regionField } from '../fields/region'
import { symbolFor } from '../components/site/Symbols'

export const Destinations: CollectionConfig = {
  slug: 'destinations',
  labels: { singular: 'Place', plural: 'Places' },
  admin: { useAsTitle: 'name', group: 'Write', defaultColumns: ['name', 'country', 'region'], components: { views: { list: { Component: '@/components/admin/board/boards#PlacesBoard' } } } },
  // Visitors can't read a hidden place; the signed-in owner can.
  endpoints: [structureEndpoint('destinations'), polishEndpoint('destinations')],
  access: { read: ({ req }) => (req.user ? true : { hidden: { not_equals: true } }), create: loggedIn, update: loggedIn, delete: loggedIn },
  hooks: { afterChange: revalidateAfterChange(), afterDelete: revalidateAfterDelete() },
  fields: [
    { name: 'heroImage', type: 'upload', relationTo: 'media', admin: { components: { Field: { path: '@/components/admin/canvas/Photos#Cover' } } } },
    { name: 'name', type: 'text', required: true, admin: { components: { Field: { path: '@/components/admin/canvas/Text#Title', clientProps: { placeholder: 'Name the place' } } } } },
    { name: 'intro', type: 'textarea', admin: { components: { Field: { path: '@/components/admin/canvas/Text#Prose', clientProps: { look: 'lead', placeholder: 'Introduce this place in a few sentences' } } } } },
    // The place guide, in the house format (src/ai/format.ts): hook, At a glance, Highlights, Do / Skip.
    { name: 'guide', type: 'richText', label: 'Place guide', admin: { className: 'cv-writing' } },
    { name: 'country', type: 'text', admin: { components: { Field: { path: '@/components/admin/canvas/Text#Line', clientProps: { label: 'Country', placeholder: 'e.g. Nepal' } } } } },
    regionField,
    {
      name: 'symbol',
      type: 'select',
      defaultValue: 'peak',
      options: Object.keys(symbolFor),
      admin: { components: { Field: { path: '@/components/admin/canvas/Choices#Chips', clientProps: { label: 'Symbol on its tile', look: 'symbols' } } } },
    },
    slugField('name', '/destinations/'),
    { name: 'lat', label: 'Latitude', type: 'number', min: -90, max: 90, admin: { components: { Field: { path: '@/components/admin/canvas/MapPinField#MapPinField' } } } },
    { name: 'lng', label: 'Longitude', type: 'number', min: -180, max: 180, admin: { components: { Field: { path: '@/components/admin/canvas/Text#Nothing' } } } },
    prayerFlagsField,
    { name: 'hidden', label: 'Hide this place from my site', type: 'checkbox', defaultValue: false },
    { name: 'aiWriter', type: 'ui', admin: { position: 'sidebar', components: { Field: '@/components/admin/AiWriter#AiWriter' } } },
    { name: 'structureCheck', type: 'ui', admin: { position: 'sidebar', components: { Field: '@/components/admin/StructureCheck#StructureCheck' } } },
  ],
}

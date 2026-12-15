import type { CollectionConfig } from 'payload'
import { prayerFlagsField } from '../fields/prayerFlags'
import { revalidateAfterChange, revalidateAfterDelete } from '../lib/revalidate'
import { loggedIn, slugField } from '../fields/slug'
import { regionOptions } from '../fields/itinerary'

export const Destinations: CollectionConfig = {
  slug: 'destinations',
  labels: { singular: 'Place', plural: 'Places' },
  admin: { useAsTitle: 'name', group: 'Write', defaultColumns: ['name', 'country', 'region'], components: { views: { list: { Component: '@/components/admin/board/boards#PlacesBoard' } } } },
  // Visitors can't read a hidden place; the signed-in owner can.
  access: { read: ({ req }) => (req.user ? true : { hidden: { not_equals: true } }), create: loggedIn, update: loggedIn, delete: loggedIn },
  hooks: { afterChange: revalidateAfterChange(), afterDelete: revalidateAfterDelete() },
  fields: [
    { name: 'heroImage', type: 'upload', relationTo: 'media', admin: { components: { Field: { path: '@/components/admin/canvas/Photos#Cover' } } } },
    { name: 'name', type: 'text', required: true, admin: { components: { Field: { path: '@/components/admin/canvas/Text#Title', clientProps: { placeholder: 'Name the place' } } } } },
    { name: 'intro', type: 'textarea', admin: { components: { Field: { path: '@/components/admin/canvas/Text#Prose', clientProps: { look: 'lead', placeholder: 'Introduce this place in a few sentences' } } } } },
    { name: 'country', type: 'text', admin: { components: { Field: { path: '@/components/admin/canvas/Text#Line', clientProps: { label: 'Country', placeholder: 'e.g. Nepal' } } } } },
    { name: 'region', type: 'select', options: regionOptions, admin: { components: { Field: { path: '@/components/admin/canvas/Choices#Chips', clientProps: { label: 'Region' } } } } },
    {
      name: 'symbol',
      type: 'select',
      defaultValue: 'peak',
      options: ['peak', 'sun', 'tent', 'wave', 'leaf', 'volcano'],
      admin: { components: { Field: { path: '@/components/admin/canvas/Choices#Chips', clientProps: { label: 'Symbol on its tile', look: 'symbols' } } } },
    },
    slugField('name', '/destinations/'),
    { name: 'lat', label: 'Latitude', type: 'number', min: -90, max: 90, admin: { components: { Field: { path: '@/components/admin/canvas/MapPinField#MapPinField' } } } },
    { name: 'lng', label: 'Longitude', type: 'number', min: -180, max: 180, admin: { components: { Field: { path: '@/components/admin/canvas/Text#Nothing' } } } },
    prayerFlagsField,
    { name: 'hidden', label: 'Hide this place from my site', type: 'checkbox', defaultValue: false },
  ],
}

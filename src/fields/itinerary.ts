import type { Field } from 'payload'

export const difficultyOptions = [
  { label: 'Easy', value: 'easy' },
  { label: 'Moderate', value: 'moderate' },
  { label: 'Challenging', value: 'challenging' },
  { label: 'Strenuous', value: 'strenuous' },
]

export const regionOptions = [
  { label: 'Himalayas', value: 'himalaya' },
  { label: 'Andes', value: 'andes' },
  { label: 'Central America', value: 'central-america' },
  { label: 'Patagonia', value: 'patagonia' },
  { label: 'Elsewhere', value: 'elsewhere' },
]

/**
 * One day / stage of a trek. Used by both journal posts and trips.
 * Altitudes feed the elevation-profile graphic; coordinates feed the map.
 */
export const itineraryField = (description: string): Field => ({
  name: 'days',
  label: 'Itinerary',
  type: 'array',
  admin: {
    description,
    components: { Field: '@/components/admin/canvas/Lists#Days' },
  },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'title', type: 'text', required: true, admin: { width: '60%' } },
        { name: 'place', type: 'text', admin: { width: '40%', description: 'Where you slept' } },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'distanceKm', label: 'Distance (km)', type: 'number', admin: { width: '25%' } },
        { name: 'hours', label: 'Walking hours', type: 'number', admin: { width: '25%' } },
        { name: 'gainM', label: 'Ascent (m)', type: 'number', admin: { width: '25%' } },
        {
          name: 'altitudeM',
          label: 'Highest point (m)',
          type: 'number',
          admin: { width: '25%' },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'lat', type: 'number', admin: { width: '50%', step: 0.0001 } },
        { name: 'lng', type: 'number', admin: { width: '50%', step: 0.0001 } },
      ],
    },
    {
      name: 'notes',
      type: 'textarea',
      admin: { description: 'Rough notes are fine — the AI writer turns them into prose.' },
    },
    { name: 'photos', type: 'upload', relationTo: 'media', hasMany: true },
  ],
})

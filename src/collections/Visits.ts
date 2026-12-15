import type { CollectionConfig } from 'payload'

/**
 * One row per day of visitor totals: numbers only, nothing about any person.
 * Only `/api/visit` (src/endpoints/visit.ts) writes here.
 */
export const Visits: CollectionConfig = {
  slug: 'visits',
  admin: { hidden: true },
  lockDocuments: false,
  access: {
    read: ({ req }) => Boolean(req.user),
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  fields: [
    { name: 'day', type: 'text', required: true, unique: true },
    { name: 'newVisitors', type: 'number', defaultValue: 0 },
    { name: 'visitors', type: 'number', defaultValue: 0 },
    // How many of the day's returning visitors were last here 1, 2 … days before (see lib/visits.ts).
    { name: 'gaps', type: 'json' },
  ],
}

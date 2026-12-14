import type { CollectionConfig } from 'payload'
import { loggedIn } from '../fields/slug'

export const Subscribers: CollectionConfig = {
  slug: 'subscribers',
  admin: {
    useAsTitle: 'email',
    components: { views: { list: { Component: '@/components/admin/board/boards#SubscribersBoard' } } },
    group: 'Sell',
    defaultColumns: ['email', 'source', 'createdAt'],
    description: 'Newsletter sign-ups. Export to Kit/Flodesk/Mailchimp from the list view.',
  },
  access: { read: loggedIn, create: loggedIn, update: loggedIn, delete: loggedIn },
  fields: [
    { name: 'email', type: 'email', required: true, unique: true },
    { name: 'firstName', type: 'text', maxLength: 80 },
    {
      name: 'source',
      type: 'text',
      admin: { description: 'Which form they used, e.g. "footer", "trip:annapurna"' },
    },
  ],
}

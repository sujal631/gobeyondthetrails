import type { CollectionConfig } from 'payload'
import { httpsUrl } from '../fields/validate'
import { loggedIn } from '../fields/slug'

export const Inquiries: CollectionConfig = {
  slug: 'inquiries',
  labels: { singular: 'Message', plural: 'Messages' },
  admin: {
    useAsTitle: 'name',
    components: { views: { list: { Component: '@/components/admin/board/boards#MessagesBoard' } } },
    group: 'Sell',
    defaultColumns: ['name', 'type', 'email', 'createdAt'],
    description: 'Brand partnerships and messages from the Work With Me page.',
  },
  access: { read: loggedIn, create: loggedIn, update: loggedIn, delete: loggedIn },
  fields: [
    { name: 'name', type: 'text', required: true, maxLength: 120 },
    { name: 'email', type: 'email', required: true },
    {
      name: 'type',
      type: 'select',
      options: [
        { label: 'Brand partnership', value: 'brand' },
        { label: 'Tourism / property collab', value: 'property' },
        { label: 'Custom trip request', value: 'custom-trip' },
        { label: 'Just saying hi', value: 'hi' },
      ],
    },
    { name: 'link', type: 'text', maxLength: 500, validate: httpsUrl },
    { name: 'message', type: 'textarea', required: true, maxLength: 5000 },
    { name: 'handled', type: 'checkbox', admin: { position: 'sidebar' } },
  ],
}

import type { CollectionConfig } from 'payload'
import { loggedIn } from '../fields/slug'

/** Created by the website (server-side) — never directly by the public API. */
export const Bookings: CollectionConfig = {
  slug: 'bookings',
  admin: {
    useAsTitle: 'name',
    components: { views: { list: { Component: '@/components/admin/board/boards#BookingsBoard' } } },
    group: 'Sell',
    defaultColumns: ['name', 'trip', 'status', 'travelers', 'createdAt'],
    description: 'Deposits paid and trip enquiries from your website.',
  },
  access: { read: loggedIn, create: loggedIn, update: loggedIn, delete: loggedIn },
  fields: [
    { name: 'trip', type: 'relationship', relationTo: 'trips', required: true },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'enquiry',
      options: [
        { label: 'Enquiry', value: 'enquiry' },
        { label: 'Awaiting payment', value: 'pending' },
        { label: 'Deposit paid', value: 'deposit-paid' },
        { label: 'Paid in full', value: 'paid' },
        { label: 'Cancelled', value: 'cancelled' },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'name', type: 'text', required: true, maxLength: 120 },
        { name: 'email', type: 'email', required: true },
        { name: 'phone', type: 'text', maxLength: 40 },
      ],
    },
    { name: 'travelers', type: 'number', defaultValue: 1, min: 1, max: 12 },
    { name: 'message', type: 'textarea', maxLength: 3000 },
    {
      name: 'payment',
      type: 'group',
      admin: { readOnly: true },
      fields: [
        { name: 'amountPaid', type: 'number', admin: { description: 'In the smallest currency unit' } },
        { name: 'currency', type: 'text' },
        { name: 'stripeSessionId', type: 'text', index: true },
      ],
    },
  ],
}

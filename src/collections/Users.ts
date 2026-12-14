import type { CollectionConfig } from 'payload'

export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: 'Person', plural: 'People' },
  admin: { useAsTitle: 'email', group: 'Settings', components: { views: { list: { Component: '@/components/admin/board/boards#UsersBoard' } } } },
  // Nobody can remove their own account, so the last way in can't be deleted by mistake.
  access: { delete: ({ req }) => (req.user ? { id: { not_equals: req.user.id } } : false) },
  auth: {
    // Lock an account for 15 minutes after 5 wrong passwords.
    maxLoginAttempts: 5,
    lockTime: 15 * 60 * 1000,
    // Studio sessions last a working day.
    tokenExpiration: 60 * 60 * 8,
    cookies: {
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'Lax',
    },
  },
  fields: [{ name: 'name', type: 'text', maxLength: 120, admin: { components: { Field: { path: '@/components/admin/canvas/Text#Line', clientProps: { label: 'Name', placeholder: 'Their name' } } } } }],
}

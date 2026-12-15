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
      // LAN_TEST is for trying the site from a phone at home, without HTTPS (see next.config.ts).
      secure: process.env.NODE_ENV === 'production' && process.env.LAN_TEST !== '1',
      sameSite: 'Lax',
    },
  },
  fields: [
    { name: 'avatar', type: 'upload', relationTo: 'media', admin: { components: { Field: { path: '@/components/admin/canvas/Portrait#Portrait' } } } },
    // Where the photo sits in its circle (lib/face.ts); set by dragging it above.
    { name: 'avatarFrame', type: 'json', admin: { components: { Field: { path: '@/components/admin/canvas/Text#Nothing' } } } },
    { name: 'name', type: 'text', maxLength: 120, admin: { components: { Field: { path: '@/components/admin/canvas/Text#Line', clientProps: { label: 'Name', placeholder: 'Their name' } } } } },
  ],
}

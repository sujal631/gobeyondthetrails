import type { Field } from 'payload'

export const slugify = (input: string) =>
  input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)

/** URL slug, filled from `sourceField` when left empty. */
export const slugField = (sourceField = 'title', prefix = '/'): Field => ({
  name: 'slug',
  type: 'text',
  index: true,
  unique: true,
  admin: {
    position: 'sidebar',
    components: { Field: { path: '@/components/admin/canvas/Text#Address', clientProps: { prefix } } },
  },
  hooks: {
    beforeValidate: [
      ({ value, data }) => {
        if (typeof value === 'string' && value.trim()) return slugify(value)
        const source = data?.[sourceField]
        return typeof source === 'string' ? slugify(source) : value
      },
    ],
  },
})

/** Public can read published docs; logged-in users can read drafts. */
export const publishedOrLoggedIn = ({ req }: { req: { user?: unknown } }) =>
  req.user ? true : { _status: { equals: 'published' } }

export const loggedIn = ({ req }: { req: { user?: unknown } }) => Boolean(req.user)

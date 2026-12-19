import type { Field, GlobalConfig } from 'payload'
import { loggedIn } from '../fields/slug'
import { revalidateSite } from '../lib/revalidate'
import { copyDefaults } from './copyDefaults'

const tabLabels: Record<keyof typeof copyDefaults, string> = {
  home: 'Home',
  journal: 'Journal',
  trips: 'Trips',
  trip: 'Trip page',
  destinations: 'Destinations',
  about: 'About',
  work: 'Work with me',
  footer: 'Footer',
}

const human = (key: string) =>
  key
    .replace(/([A-Z])/g, ' $1')
    .replace(/(\d)/g, ' $1')
    .replace(/^./, (c) => c.toUpperCase())
    .trim()

/**
 * Lines whose section was removed from the site. Their columns stay (dropping them
 * needs a migration and would stop the local dev server with a prompt), but they
 * are hidden so the Studio never shows text that appears nowhere.
 */
const RETIRED: Partial<Record<keyof typeof copyDefaults, string[]>> = {
  trips: ['privateEyebrow', 'privateTitle', 'privateBody'],
}

/** One text box per line of copy, pre-filled with today's wording. */
const fieldsFor = (page: keyof typeof copyDefaults): Field[] =>
  Object.entries(copyDefaults[page]).map(([name, value]) => ({
    name,
    label: human(name),
    type: value.length > 70 ? 'textarea' : 'text',
    defaultValue: value,
    maxLength: 400,
    admin: RETIRED[page]?.includes(name)
      ? { hidden: true }
      : { components: { Field: { path: '@/components/admin/canvas/Text#Wording', clientProps: { label: human(name), original: value } } } },
  })) as Field[]

export const Copy: GlobalConfig = {
  slug: 'copy',
  label: 'Page text',
  admin: {
    group: 'Settings',
    description:
      'Every headline, intro and button on the site. Click any line and type. Leave one empty to use the original wording.',
  },
  access: { read: () => true, update: loggedIn },
  hooks: { afterChange: [({ doc }) => (revalidateSite(), doc)] },
  fields: [
    {
      type: 'tabs',
      tabs: (Object.keys(copyDefaults) as (keyof typeof copyDefaults)[]).map((page) => ({
        name: page,
        label: tabLabels[page],
        fields: fieldsFor(page),
      })),
    },
  ],
}

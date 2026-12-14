import type { Field } from 'payload'

/** Per-page control of the prayer flags across a page's hero. */
export const prayerFlagsField: Field = {
  name: 'prayerFlags',
  label: 'Prayer flags',
  type: 'select',
  defaultValue: 'auto',
  options: [
    { label: 'Automatic: on for Himalayan places', value: 'auto' },
    { label: 'Always show', value: 'on' },
    { label: 'Never show', value: 'off' },
  ],
  admin: {
    position: 'sidebar',
    components: { Field: { path: '@/components/admin/canvas/Choices#Chips', clientProps: { label: 'Prayer flags' } } },
    description: 'Nepali prayer flags (lungta) across the top of this page. Automatic shows them when the region is Himalayas.',
  },
}

/** Should this page show prayer flags? 'auto' (or unset) means: only for the Himalayas. */
export const showPrayerFlags = (doc: { prayerFlags?: string | null; region?: string | null }) =>
  doc.prayerFlags === 'on' || ((doc.prayerFlags ?? 'auto') === 'auto' && doc.region === 'himalaya')

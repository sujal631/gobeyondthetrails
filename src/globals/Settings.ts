import type { GlobalConfig } from 'payload'
import { loggedIn } from '../fields/slug'
import { httpsUrl } from '../fields/validate'
import { revalidateSite } from '../lib/revalidate'
import { cleanLayout } from '../lib/layout'
import { cleanSpacing } from '../lib/spacing'

export const Settings: GlobalConfig = {
  slug: 'settings',
  label: 'Site settings',
  admin: { group: 'Settings' },
  access: { read: () => true, update: loggedIn },
  hooks: { afterChange: [({ doc }) => (revalidateSite(), doc)] },
  fields: [
    {
      // Order of sections and cards, set by dragging in Studio → Edit my site.
      name: 'layout',
      type: 'json',
      admin: { hidden: true },
      hooks: { beforeChange: [({ value }) => (value === undefined ? value : cleanLayout(value))] },
    },
    {
      // Set visually in Studio → Edit my site.
      name: 'spacing',
      type: 'json',
      admin: { hidden: true },
      hooks: { beforeChange: [({ value }) => (value === undefined ? value : cleanSpacing(value))] },
    },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Brand',
          fields: [
            {
              type: 'row',
              admin: { className: 'cv-facts' },
              fields: [
                { name: 'siteName', type: 'text', required: true, defaultValue: 'Beyond the Trails', maxLength: 40, admin: { components: { Field: { path: '@/components/admin/canvas/Text#Line', clientProps: { label: 'Site name' } } } } },
                { name: 'authorName', type: 'text', defaultValue: 'Your Name', admin: { components: { Field: { path: '@/components/admin/canvas/Text#Line', clientProps: { label: 'Your name' } } } } },
              ],
            },
            { name: 'tagline', type: 'text', defaultValue: 'Trail stories from Nepal and beyond, and small group hikes you can join', admin: { components: { Field: { path: '@/components/admin/canvas/Text#Line', clientProps: { label: 'Tagline' } } } } },
            { name: 'contactEmail', type: 'email', admin: { components: { Field: { path: '@/components/admin/canvas/Text#Line', clientProps: { label: 'Contact email', placeholder: 'you@example.com' } } } } },
            {
              name: 'socials',
              type: 'group',
              label: 'Your profiles',
              admin: { description: 'Paste the full link to each. The right icon is picked from the link. Leave empty to hide.', className: 'cv-socials' },
              fields: [
                { name: 'instagram', type: 'text', validate: httpsUrl, admin: { components: { Field: { path: '@/components/admin/canvas/Text#Line', clientProps: { label: 'Instagram', placeholder: 'https://' } } } } },
                { name: 'facebook', type: 'text', validate: httpsUrl, admin: { components: { Field: { path: '@/components/admin/canvas/Text#Line', clientProps: { label: 'Facebook', placeholder: 'https://' } } } } },
                { name: 'youtube', type: 'text', validate: httpsUrl, admin: { components: { Field: { path: '@/components/admin/canvas/Text#Line', clientProps: { label: 'YouTube', placeholder: 'https://' } } } } },
                { name: 'tiktok', type: 'text', validate: httpsUrl, admin: { components: { Field: { path: '@/components/admin/canvas/Text#Line', clientProps: { label: 'TikTok', placeholder: 'https://' } } } } },
                { name: 'pinterest', type: 'text', validate: httpsUrl, admin: { components: { Field: { path: '@/components/admin/canvas/Text#Line', clientProps: { label: 'Pinterest', placeholder: 'https://' } } } } },
                { name: 'strava', type: 'text', validate: httpsUrl, admin: { components: { Field: { path: '@/components/admin/canvas/Text#Line', clientProps: { label: 'Strava', placeholder: 'https://' } } } } },
                { name: 'komoot', type: 'text', validate: httpsUrl, admin: { components: { Field: { path: '@/components/admin/canvas/Text#Line', clientProps: { label: 'Komoot', placeholder: 'https://' } } } } },
                { name: 'x', type: 'text', validate: httpsUrl, admin: { components: { Field: { path: '@/components/admin/canvas/Text#Line', clientProps: { label: 'X (Twitter)', placeholder: 'https://' } } } } },
              ],
            },
          ],
        },
        {
          label: 'Page covers',
          description: 'The big photo at the top of each page. Leave one empty to keep the photo that page shows on its own.',
          fields: [
            {
              type: 'row',
              admin: { className: 'cv-pair' },
              fields: [
                { name: 'aboutHero', type: 'upload', relationTo: 'media', admin: { components: { Field: { path: '@/components/admin/canvas/Photos#Cover', clientProps: { label: 'About page', help: 'Empty: the home cover.' } } } } },
                { name: 'workHero', type: 'upload', relationTo: 'media', admin: { components: { Field: { path: '@/components/admin/canvas/Photos#Cover', clientProps: { label: 'Work with me', help: 'Empty: the home cover.' } } } } },
              ],
            },
            {
              type: 'row',
              admin: { className: 'cv-pair' },
              fields: [
                { name: 'journalHero', type: 'upload', relationTo: 'media', admin: { components: { Field: { path: '@/components/admin/canvas/Photos#Cover', clientProps: { label: 'Journal', help: 'Empty: the newest story’s photo.' } } } } },
                { name: 'tripsHero', type: 'upload', relationTo: 'media', admin: { components: { Field: { path: '@/components/admin/canvas/Photos#Cover', clientProps: { label: 'Trips', help: 'Empty: the next departure’s photo.' } } } } },
              ],
            },
            {
              type: 'row',
              admin: { className: 'cv-pair' },
              fields: [
                { name: 'destinationsHero', type: 'upload', relationTo: 'media', admin: { components: { Field: { path: '@/components/admin/canvas/Photos#Cover', clientProps: { label: 'Destinations', help: 'Empty: the most explored place’s photo.' } } } } },
                { name: 'signoffImage', type: 'upload', relationTo: 'media', admin: { components: { Field: { path: '@/components/admin/canvas/Photos#Cover', clientProps: { label: 'Home sign-off', help: 'Behind the sign-off at the bottom of the home page. Empty: the home cover.' } } } } },
              ],
            },
          ],
        },
        {
          label: 'Home page',
          fields: [
            { name: 'heroImage', type: 'upload', relationTo: 'media', admin: { components: { Field: { path: '@/components/admin/canvas/Photos#Cover', clientProps: { label: 'Home cover' } } } } },
            { name: 'heroHeadline', type: 'text', defaultValue: 'Let’s take the long way up.', admin: { components: { Field: { path: '@/components/admin/canvas/Text#Line', clientProps: { label: 'Headline' } } } } },
            {
              name: 'heroSub',
              type: 'textarea',
              // Optional; empty by default (the owner prefers the headline and buttons alone).
              admin: { components: { Field: { path: '@/components/admin/canvas/Text#Prose', clientProps: { label: 'Under the headline (optional)' } } } },
            },
            { name: 'heroNote', type: 'text', defaultValue: 'boots on?', admin: { components: { Field: { path: '@/components/admin/canvas/Text#Prose', clientProps: { look: 'hand', label: 'Handwritten aside', placeholder: 'A little scribble' } } } } },
            { name: 'heroVideoUrl', type: 'text', validate: httpsUrl, admin: { components: { Field: { path: '@/components/admin/canvas/Text#Line', clientProps: { label: 'Cover video (optional)', placeholder: 'https://….mp4', help: 'A muted loop shown instead of the cover photo.' } } } } },
            {
              type: 'row',
              admin: { className: 'cv-pair' },
              fields: [
                { name: 'portrait', type: 'upload', relationTo: 'media', admin: { components: { Field: { path: '@/components/admin/canvas/Photos#Cover', clientProps: { label: 'Your portrait' } } } } },
                { name: 'aboutShort', type: 'textarea', admin: { components: { Field: { path: '@/components/admin/canvas/Text#Prose', clientProps: { label: 'About you, briefly', placeholder: 'Two or three sentences' } } } } },
              ],
            },
            { name: 'manifesto', type: 'textarea', admin: { components: { Field: { path: '@/components/admin/canvas/Text#Prose', clientProps: { label: 'Why I walk', placeholder: 'The sentence that lights up as people scroll' } } } } },
            {
              name: 'stats',
              type: 'array',
              maxRows: 3,
              admin: { components: { Field: { path: '@/components/admin/canvas/Lists#Pairs', clientProps: { label: 'Your numbers', help: 'Real numbers only, up to three. Or let the site fill one in and keep it current: {next-trip} (date of the next trip), {next-trip-name}, {highest} (highest point in your stories), {countries}, {stories}. A line with nothing to show is hidden.', add: 'Add a number', max: 3, a: 'value', b: 'label', aLabel: 'e.g. 5,416 m', bLabel: 'e.g. highest pass crossed' } } } },
              fields: [
                { name: 'value', type: 'text', required: true },
                { name: 'label', type: 'text', required: true },
              ],
            },
          ],
        },
        {
          label: 'Trips page',
          fields: [
            {
              name: 'tripSteps',
              label: 'How booking works',
              type: 'array',
              maxRows: 4,
              admin: { components: { Field: { path: '@/components/admin/canvas/Lists#Pairs', clientProps: { label: 'How booking works', help: 'Up to four steps. Leave empty to use the standard wording.', add: 'Add a step', max: 4, a: 'title', b: 'body', aLabel: 'Step title', bLabel: 'What happens in this step', aMax: 40, bMax: 220 } } } },
              fields: [
                { name: 'title', type: 'text', required: true, maxLength: 40 },
                { name: 'body', type: 'textarea', required: true, maxLength: 220 },
              ],
            },
          ],
        },
        {
          label: 'About page',
          fields: [{ name: 'aboutStory', type: 'richText', label: 'Your story', admin: { className: 'cv-writing' } }],
        },
        {
          label: 'AI writer',
          fields: [
            {
              name: 'voiceProfile',
              type: 'textarea',
              // Private: only the Studio and the AI writer read this.
              access: { read: loggedIn },
              admin: { components: { Field: { path: '@/components/admin/canvas/Text#Prose', clientProps: { label: 'How you sound (private)', placeholder: 'Phrases you use, things you never say, how you talk about altitude, food, your group.', help: 'The AI writer follows this every time.' } } } },
            },
            {
              name: 'writingRules',
              type: 'textarea',
              access: { read: loggedIn },
              admin: { components: { Field: { path: '@/components/admin/canvas/Text#Prose', clientProps: { label: 'Hard rules (private)', placeholder: 'e.g. Always use metres and kilometres. Never call a trek easy.' } } } },
            },
          ],
        },
        {
          label: 'Prayer flags',
          description: 'Trips, places and stories have their own switch on their page.',
          fields: [
            { name: 'prayerFlagsHomeHero', type: 'checkbox', defaultValue: true, admin: { components: { Field: { path: '@/components/admin/canvas/Choices#Toggle', clientProps: { label: 'Flags over the home cover', help: 'Across the sky of the home page photo' } } } } },
            { name: 'prayerFlagsBands', type: 'checkbox', defaultValue: true, admin: { components: { Field: { path: '@/components/admin/canvas/Choices#Toggle', clientProps: { label: 'Flags over “why I walk”', help: 'On the home and About pages' } } } } },
          ],
        },
      ],
    },
  ],
}

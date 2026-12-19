import { APIError, type CollectionConfig } from 'payload'
import { polishEndpoint, structureEndpoint } from '../ai/endpoints'
import { prayerFlagsField } from '../fields/prayerFlags'
import { revalidateAfterChange, revalidateAfterDelete } from '../lib/revalidate'
import { publishedOrLoggedIn, loggedIn, slugField } from '../fields/slug'
import { difficultyOptions, itineraryField } from '../fields/itinerary'
import { regionField } from '../fields/region'

export const Trips: CollectionConfig = {
  slug: 'trips',
  labels: { singular: 'Trip', plural: 'Trips' },
  admin: {
    useAsTitle: 'title',
    components: { views: { list: { Component: '@/components/admin/board/boards#TripsBoard' } } },
    group: 'Sell',
    defaultColumns: ['title', 'status', 'bookingMode', 'startDate', 'spotsLeft'],
    description:
      'Group trips you sell. Choose how people book: pay a deposit here, go to a partner, or send an enquiry.',
    preview: (doc) => `${process.env.NEXT_PUBLIC_SERVER_URL || ''}/trips/${doc?.slug ?? ''}?preview=1`,
  },
  versions: { drafts: true },
  endpoints: [structureEndpoint('trips'), polishEndpoint('trips')],
  access: {
    read: publishedOrLoggedIn,
    create: loggedIn,
    update: loggedIn,
    delete: loggedIn,
  },
  hooks: {
    beforeDelete: [
      // The database won't allow it anyway; say why in plain words.
      async ({ id, req }) => {
        const { totalDocs } = await req.payload.count({ collection: 'bookings', where: { trip: { equals: id } }, req })
        if (totalDocs) throw new APIError(`This trip has ${totalDocs} booking${totalDocs === 1 ? '' : 's'}. Delete those first, or mark the trip Completed instead.`, 400, null, true)
      },
    ],
    afterChange: revalidateAfterChange(),
    afterDelete: revalidateAfterDelete(),
  },
  fields: [
    // The order here is the order on the screen: the page you see, top to bottom.
    { name: 'heroImage', type: 'upload', relationTo: 'media', admin: { components: { Field: { path: '@/components/admin/canvas/Photos#Cover' } } } },
    { name: 'title', type: 'text', required: true, admin: { components: { Field: { path: '@/components/admin/canvas/Text#Title', clientProps: { placeholder: 'Name your trip' } } } } },
    { name: 'summary', type: 'textarea', required: true, admin: { components: { Field: { path: '@/components/admin/canvas/Text#Prose', clientProps: { look: 'lead', placeholder: 'Say what this trip is in two or three sentences' } } } } },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'The page',
          fields: [
            {
              type: 'row',
              admin: { className: 'cv-facts' },
              fields: [
                { name: 'country', type: 'text', admin: { components: { Field: { path: '@/components/admin/canvas/Text#Line', clientProps: { label: 'Country', placeholder: 'e.g. Nepal' } } } } },
                { name: 'destination', type: 'relationship', relationTo: 'destinations', admin: { components: { Field: { path: '@/components/admin/canvas/Choices#Pick', clientProps: { label: 'Place on your site', collection: 'destinations', titleField: 'name' } } } } },
              ],
            },
            regionField,
            { name: 'difficulty', type: 'select', options: difficultyOptions, admin: { components: { Field: { path: '@/components/admin/canvas/Choices#Chips', clientProps: { label: 'How hard is it?' } } } } },
            { name: 'gallery', type: 'upload', relationTo: 'media', hasMany: true, admin: { components: { Field: { path: '@/components/admin/canvas/Photos#Gallery', clientProps: { label: 'Gallery', help: 'Drag to put them in order.' } } } } },
            { name: 'description', type: 'richText', label: 'About the trip', admin: { className: 'cv-writing' } },
            {
              name: 'highlights',
              type: 'array',
              admin: { components: { Field: { path: '@/components/admin/canvas/Lists#Lines', clientProps: { label: 'Highlights', mark: 'star', add: 'Add a highlight' } } } },
              fields: [{ name: 'text', type: 'text', required: true }],
            },
          ],
        },
        {
          label: 'Day by day',
          fields: [
            itineraryField('Each day of the trip. Altitudes draw the elevation profile on the trip page.'),
            {
              type: 'row',
              admin: { className: 'cv-pair' },
              fields: [
                { name: 'included', type: 'array', admin: { components: { Field: { path: '@/components/admin/canvas/Lists#Lines', clientProps: { label: 'Included', mark: 'yes', add: 'Add something included' } } } }, fields: [{ name: 'text', type: 'text', required: true }] },
                { name: 'excluded', label: 'Not included', type: 'array', admin: { components: { Field: { path: '@/components/admin/canvas/Lists#Lines', clientProps: { label: 'Not included', mark: 'no', add: 'Add something not included' } } } }, fields: [{ name: 'text', type: 'text', required: true }] },
              ],
            },
          ],
        },
        {
          label: 'Dates & price',
          fields: [
            {
              type: 'row',
              admin: { className: 'cv-pair' },
              fields: [
                { name: 'startDate', type: 'date', required: true, admin: { components: { Field: { path: '@/components/admin/canvas/Choices#DateCard', clientProps: { label: 'Starts' } } } } },
                { name: 'endDate', type: 'date', required: true, admin: { components: { Field: { path: '@/components/admin/canvas/Choices#DateCard', clientProps: { label: 'Ends' } } } } },
              ],
            },
            {
              name: 'currency',
              type: 'select',
              defaultValue: 'usd',
              options: ['usd', 'eur', 'gbp', 'aud', 'cad'],
              admin: { components: { Field: { path: '@/components/admin/canvas/Choices#Chips', clientProps: { label: 'Currency' } } } },
            },
            {
              type: 'row',
              admin: { className: 'cv-stats' },
              fields: [
                { name: 'price', type: 'number', required: true, admin: { components: { Field: { path: '@/components/admin/canvas/Choices#Stat', clientProps: { label: 'Price per person', unit: 'money' } } } } },
                { name: 'singleSupplement', type: 'number', admin: { components: { Field: { path: '@/components/admin/canvas/Choices#Stat', clientProps: { label: 'Private room extra', unit: 'money' } } } } },
              ],
            },
            {
              type: 'row',
              admin: { className: 'cv-stats' },
              fields: [
                { name: 'groupMin', type: 'number', defaultValue: 6, admin: { components: { Field: { path: '@/components/admin/canvas/Choices#Stat', clientProps: { label: 'Smallest group', unit: 'people' } } } } },
                { name: 'groupMax', type: 'number', defaultValue: 14, admin: { components: { Field: { path: '@/components/admin/canvas/Choices#Stat', clientProps: { label: 'Largest group', unit: 'people' } } } } },
                { name: 'spotsLeft', type: 'number', admin: { components: { Field: { path: '@/components/admin/canvas/Choices#Stat', clientProps: { label: 'Spots left', unit: 'open' } } } } },
              ],
            },
            { name: 'paymentNote', type: 'text', defaultValue: 'Payment plans available', admin: { components: { Field: { path: '@/components/admin/canvas/Text#Line', clientProps: { label: 'Note beside the price', placeholder: 'e.g. Payment plans available' } } } } },
          ],
        },
        {
          label: 'Questions',
          fields: [
            {
              name: 'faq',
              type: 'array',
              admin: { components: { Field: '@/components/admin/canvas/Lists#Faq' } },
              fields: [
                { name: 'question', type: 'text', required: true },
                { name: 'answer', type: 'textarea', required: true },
              ],
            },
            { name: 'cancellationPolicy', type: 'textarea', admin: { components: { Field: { path: '@/components/admin/canvas/Text#Prose', clientProps: { label: 'Cancellation policy', placeholder: 'What happens if someone cancels?' } } } } },
          ],
        },
      ],
    },
    { name: 'aiWriter', type: 'ui', admin: { position: 'sidebar', components: { Field: '@/components/admin/AiWriter#AiWriter' } } },
    { name: 'structureCheck', type: 'ui', admin: { position: 'sidebar', components: { Field: '@/components/admin/StructureCheck#StructureCheck' } } },
    {
      name: 'itineraryCheck',
      type: 'ui',
      admin: { position: 'sidebar', components: { Field: '@/components/admin/ItineraryCheck#ItineraryCheck' } },
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'open',
      options: [
        { label: 'Open for booking', value: 'open' },
        { label: 'Coming soon (interest list)', value: 'coming-soon' },
        { label: 'Waitlist only', value: 'waitlist' },
        { label: 'Sold out', value: 'sold-out' },
        { label: 'Completed', value: 'completed' },
      ],
      admin: { position: 'sidebar', components: { Field: { path: '@/components/admin/canvas/Choices#Chips', clientProps: { label: 'Booking status' } } } },
    },
    {
      name: 'bookingMode',
      label: 'How people book',
      type: 'radio',
      required: true,
      defaultValue: 'enquiry',
      options: [
        { label: 'Deposit on my site (Stripe)', value: 'direct' },
        { label: 'Partner website', value: 'partner' },
        { label: 'Enquiry form', value: 'enquiry' },
      ],
      admin: { position: 'sidebar', components: { Field: { path: '@/components/admin/canvas/Choices#Chips', clientProps: { label: 'How people book', look: 'cards', hints: { direct: 'They pay part now, by card', partner: 'They book on another site', enquiry: 'They write to you first' } } } } },
    },
    {
      name: 'depositPercent',
      type: 'number',
      defaultValue: 25,
      min: 5,
      max: 100,
      admin: {
        position: 'sidebar',
        condition: (data) => data?.bookingMode === 'direct',
        components: { Field: { path: '@/components/admin/canvas/Choices#Slider', clientProps: { label: 'Deposit', min: 5, max: 100, step: 5, unit: '%' } } },
      },
    },
    {
      name: 'partner',
      type: 'group',
      admin: { position: 'sidebar', condition: (data) => data?.bookingMode === 'partner' },
      fields: [
        { name: 'name', type: 'text', admin: { components: { Field: { path: '@/components/admin/canvas/Text#Line', clientProps: { label: 'Partner name', placeholder: 'e.g. TrovaTrip' } } } } },
        { name: 'url', type: 'text', admin: { components: { Field: { path: '@/components/admin/canvas/Text#Line', clientProps: { label: 'Booking page link', placeholder: 'https://' } } } } },
      ],
    },
    slugField('title', '/trips/'),
    prayerFlagsField,
  ],
}

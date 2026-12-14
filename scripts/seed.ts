/**
 * Sample content so the design can be seen before real stories exist.
 * Run:  npm run seed
 * Everything here is placeholder — replace or delete it from the Studio.
 * Images are generated illustrations (flagged isIllustration), not photos.
 */
import sharp from 'sharp'
import { getPayload } from 'payload'
import { convertMarkdownToLexical, editorConfigFactory } from '@payloadcms/richtext-lexical'
import config from '@payload-config'

type Scene = { sky: [string, string]; ridges: string[]; sun: string; snow?: boolean; volcano?: boolean }

const scenes: Record<string, Scene> = {
  himalayaDawn: { sky: ['#f6c9a4', '#cfe0e3'], ridges: ['#a9b8c6', '#7f93a6', '#4f6352', '#2f3b26'], sun: '#ee6b17', snow: true },
  himalayaBlue: { sky: ['#dfe9ee', '#9fc0cc'], ridges: ['#c9d6de', '#8aa2b0', '#556b5a', '#2d3a22'], sun: '#faf9f4', snow: true },
  andesDusk: { sky: ['#e7a37c', '#8879e1'], ridges: ['#b98a8f', '#7c6178', '#4a4a3a', '#26291a'], sun: '#fce1d1', snow: true },
  volcano: { sky: ['#f3d9b8', '#dedd95'], ridges: ['#9aa874', '#6f8448', '#4f6814', '#2a3312'], sun: '#ee6b17', volcano: true },
  patagonia: { sky: ['#e7e3ff', '#b7c9d6'], ridges: ['#bfc8d6', '#8494a8', '#5b6b5c', '#2f3b26'], sun: '#faf9f4', snow: true },
  forest: { sky: ['#ede9de', '#d8dab3'], ridges: ['#a7b08a', '#7b8a55', '#4f6814', '#212512'], sun: '#ee6b17' },
}

function ridge(seed: number, base: number, amp: number, w: number, h: number, jag: number) {
  let d = `M0 ${h} L0 ${base}`
  const steps = 22
  for (let i = 0; i <= steps; i++) {
    const x = (i / steps) * w
    const y =
      base -
      Math.abs(Math.sin(i * 0.55 + seed) * amp) -
      Math.abs(Math.sin(i * 1.7 + seed * 2.3) * amp * 0.35) -
      (i % 2 ? jag : 0)
    d += ` L${x.toFixed(1)} ${y.toFixed(1)}`
  }
  return `${d} L${w} ${h} Z`
}

function sceneSvg(name: keyof typeof scenes, seed: number, w = 2000, h = 1250) {
  const s = scenes[name]
  const layers = s.ridges
    .map((c, i) => {
      const base = h * (0.52 + i * 0.12)
      const amp = h * (0.26 - i * 0.045)
      const path = ridge(seed + i * 1.3, base, amp, w, h, i === 0 ? 18 : 6)
      // Snow: the back ridge gets a soft white gradient toward its peaks.
      const fill = s.snow && i === 0 ? 'url(#snow)' : c
      return `<path d="${path}" fill="${fill}"/>`
    })
    .join('')
  const volcano = s.volcano
    ? `<path d="M${w * 0.38} ${h * 0.62} L${w * 0.56} ${h * 0.2} L${w * 0.6} ${h * 0.22} L${w * 0.64} ${h * 0.19} L${w * 0.84} ${h * 0.62} Z" fill="#5a4a3e"/>
       <path d="M${w * 0.57} ${h * 0.17} c-30 -40 20 -60 10 -110 c50 30 30 70 80 60 c10 50 -50 70 -90 50z" fill="#e0dbce" opacity=".9"/>`
    : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${s.sky[1]}"/><stop offset="1" stop-color="${s.sky[0]}"/></linearGradient>
    <linearGradient id="snow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#faf9f4"/><stop offset=".38" stop-color="${s.ridges[0]}"/></linearGradient>
  </defs>
  <rect width="${w}" height="${h}" fill="url(#sky)"/>
  <circle cx="${w * (0.25 + (seed % 5) * 0.12)}" cy="${h * 0.26}" r="${h * 0.075}" fill="${s.sun}" opacity=".95"/>
  ${volcano}${layers}
</svg>`
}

async function makeImage(name: keyof typeof scenes, seed: number) {
  return sharp(Buffer.from(sceneSvg(name, seed))).jpeg({ quality: 86 }).toBuffer()
}

const md = (s: string) => s.trim()

async function run() {
  const payload = await getPayload({ config })
  const editorConfig = await editorConfigFactory.default({ config: payload.config })
  const rich = (markdown: string) => convertMarkdownToLexical({ editorConfig, markdown }) as never

  const existing = await payload.find({ collection: 'posts', limit: 1, depth: 0 })
  if (existing.totalDocs > 0) {
    payload.logger.info('Content already exists — skipping seed.')
    process.exit(0)
  }

  // Admin user for local development only — change the password immediately.
  const users = await payload.find({ collection: 'users', limit: 1 })
  if (!users.totalDocs) {
    await payload.create({
      collection: 'users',
      data: { email: process.env.SEED_ADMIN_EMAIL || 'admin@example.test', password: process.env.SEED_ADMIN_PASSWORD || 'change-me-now', name: 'Admin' },
    })
  }

  const upload = async (scene: keyof typeof scenes, seed: number, alt: string, location?: string) =>
    payload.create({
      collection: 'media',
      data: { alt, location, isIllustration: true, caption: 'Placeholder illustration — replace with your photo' },
      file: { data: await makeImage(scene, seed), mimetype: 'image/jpeg', name: `${scene}-${seed}.jpg`, size: 0 },
    })

  payload.logger.info('Generating placeholder illustrations…')
  const img = {
    hero: await upload('himalayaDawn', 3, 'Illustrated Himalayan ridgeline at dawn', 'Placeholder'),
    annapurna: await upload('himalayaBlue', 7, 'Illustrated snow peaks above a green valley'),
    mardi: await upload('himalayaDawn', 11, 'Illustrated peak glowing orange at sunrise'),
    salkantay: await upload('andesDusk', 5, 'Illustrated Andean peaks under a violet dusk sky'),
    acatenango: await upload('volcano', 2, 'Illustrated smoking volcano above green ridges'),
    patagonia: await upload('patagonia', 9, 'Illustrated granite towers under a pale sky'),
    forest: await upload('forest', 4, 'Illustrated forested hills in layers'),
    portrait: await upload('forest', 13, 'Placeholder — replace with a photo of you'),
  }

  payload.logger.info('Settings…')
  await payload.updateGlobal({
    slug: 'settings',
    data: {
      siteName: 'Go Beyond The Trails',
      authorName: 'Your Name',
      tagline: 'Trekking notes from the Himalayas to the Andes',
      heroHeadline: 'Walk further than the map.',
      heroSub:
        'Honest trek guides and small-group trips through the mountains I grew up in — and the ones I fell for on the other side of the world.',
      heroNote: 'boots on?',
      heroImage: img.hero.id,
      portrait: img.portrait.id,
      aboutShort:
        'Sample bio — replace in Site settings. I was born in Nepal and grew up with mountains on the horizon. Now I write about the trails I love in the Himalayas and Latin America, and host small groups who want to walk them properly.',
      manifesto:
        'The best trails are slow ones. You notice the prayer flags, the farmer’s dog, the way the air thins. I plan trips with time to acclimatise, local guides paid fairly, and room to stop for tea.',
      stats: [
        { value: 'Nepal', label: 'Where I grew up' },
        { value: '5,416 m', label: 'Thorong La, Annapurna Circuit' },
        { value: 'Edit me', label: 'Add your own real numbers in Site settings' },
      ],
      aboutStory: rich(
        md(`
## Where I’m from

Replace this with your story — where you grew up, your first trek, and why you started hosting trips. Open **Studio → Site settings → About page**, or write it in your own words in the AI notes of a story and let the AI writer polish it.

## Why small groups

A short paragraph on how you run trips: group size, local guides, acclimatisation, what makes your trips different.
`),
      ),
      voiceProfile:
        'Warm, practical, a little funny. I talk to the reader like a friend planning a trip. I mention tea a lot. I am honest about hard days and never oversell. I grew up in Nepal so I explain local customs with care, not as exotic.',
      writingRules:
        'Metric units. Never call a high-altitude trek easy. Always include an acclimatisation note above 3,000 m. Use “teahouse”, not “tea house”.',
    },
  })

  payload.logger.info('Destinations…')
  const dest = {
    annapurna: await payload.create({ collection: 'destinations', data: { name: 'Annapurna', country: 'Nepal', region: 'himalaya', lat: 28.65, lng: 84.05, symbol: 'peak', heroImage: img.annapurna.id, intro: 'Rice terraces, rhododendron forest and one very high pass.' } }),
    everest: await payload.create({ collection: 'destinations', data: { name: 'Khumbu', country: 'Nepal', region: 'himalaya', lat: 27.88, lng: 86.75, symbol: 'sun', heroImage: img.hero.id, intro: 'Sherpa villages, monasteries and the highest peaks on earth.' } }),
    cusco: await payload.create({ collection: 'destinations', data: { name: 'Cusco & Salkantay', country: 'Peru', region: 'andes', lat: -13.4, lng: -72.55, symbol: 'tent', heroImage: img.salkantay.id, intro: 'Glacier passes, cloud forest and the back door to Machu Picchu.' } }),
    antigua: await payload.create({ collection: 'destinations', data: { name: 'Antigua volcanoes', country: 'Guatemala', region: 'central-america', lat: 14.5, lng: -90.88, symbol: 'volcano', heroImage: img.acatenango.id, intro: 'Overnight on Acatenango, watching Fuego erupt.' } }),
    torres: await payload.create({ collection: 'destinations', data: { name: 'Torres del Paine', country: 'Chile', region: 'patagonia', lat: -50.94, lng: -73.41, symbol: 'wave', heroImage: img.patagonia.id, intro: 'Wind, granite towers and blue glacial lakes.' } }),
  }

  payload.logger.info('Trips…')
  const anna = await payload.create({
    collection: 'trips',
    draft: false,
    data: {
      _status: 'published',
      title: 'Annapurna Circuit & Thorong La',
      summary:
        'Sixteen days around the Annapurna massif with time to acclimatise properly before crossing Thorong La. Teahouse nights, local guides, and the best dal bhat of your life. [Sample trip — edit or delete]',
      heroImage: img.annapurna.id,
      gallery: [img.annapurna.id, img.mardi.id, img.hero.id],
      startDate: '2027-10-08',
      endDate: '2027-10-23',
      price: 2890,
      currency: 'usd',
      singleSupplement: 340,
      groupMin: 6,
      groupMax: 12,
      spotsLeft: 4,
      region: 'himalaya',
      country: 'Nepal',
      difficulty: 'strenuous',
      destination: dest.annapurna.id,
      status: 'open',
      bookingMode: 'direct',
      depositPercent: 25,
      highlights: [
        { text: 'Cross Thorong La (5,416 m) with two acclimatisation days built in' },
        { text: 'Stay in family-run teahouses the whole way' },
        { text: 'Hot springs at Tatopani to finish' },
        { text: 'Kathmandu welcome dinner with my family’s favourite momo' },
      ],
      days: [
        { title: 'Kathmandu to Besisahar', place: 'Besisahar', altitudeM: 760, lat: 28.2306, lng: 84.3787 },
        { title: 'Jeep to Chame', place: 'Chame', altitudeM: 2670, lat: 28.5509, lng: 84.2413 },
        { title: 'Chame to Upper Pisang', place: 'Upper Pisang', distanceKm: 14, hours: 6, gainM: 630, altitudeM: 3300, lat: 28.6214, lng: 84.1404 },
        { title: 'Upper Pisang to Manang', place: 'Manang', distanceKm: 19, hours: 7, gainM: 560, altitudeM: 3540, lat: 28.6667, lng: 84.0167 },
        { title: 'Acclimatisation day in Manang', place: 'Manang', gainM: 500, altitudeM: 4000, lat: 28.6667, lng: 84.0167 },
        { title: 'Manang to Yak Kharka', place: 'Yak Kharka', distanceKm: 10, hours: 4, gainM: 480, altitudeM: 4020, lat: 28.7076, lng: 83.9913 },
        { title: 'Yak Kharka to High Camp', place: 'Thorong High Camp', distanceKm: 8, hours: 5, gainM: 860, altitudeM: 4880, lat: 28.7836, lng: 83.9555 },
        { title: 'Over Thorong La to Muktinath', place: 'Muktinath', distanceKm: 15, hours: 9, gainM: 540, altitudeM: 5416, lat: 28.7944, lng: 83.9372 },
        { title: 'Muktinath to Jomsom', place: 'Jomsom', altitudeM: 2720, lat: 28.7804, lng: 83.7239 },
        { title: 'Tatopani hot springs', place: 'Tatopani', altitudeM: 1190, lat: 28.4837, lng: 83.6527 },
      ],
      included: [
        { text: 'Licensed local guide and porters (1 porter per 2 trekkers)' },
        { text: 'All teahouse accommodation on trek' },
        { text: 'ACAP & TIMS permits' },
        { text: '3 nights in Kathmandu, twin share' },
        { text: 'Ground transport as listed' },
      ],
      excluded: [{ text: 'International flights' }, { text: 'Travel insurance (must cover 5,500 m)' }, { text: 'Meals on trek (budget ~$30/day)' }, { text: 'Tips' }],
      faq: [
        { question: 'How fit do I need to be?', answer: 'You should be comfortable walking 6–8 hours on consecutive days with some steep climbs. I send a 12-week training plan when you book.' },
        { question: 'What about altitude sickness?', answer: 'The itinerary includes acclimatisation days and climbs slowly above 3,000 m. Guides carry a pulse oximeter and we always have a descent plan.' },
      ],
      cancellationPolicy: 'Sample policy — replace with your own. Deposits are refundable up to 90 days before departure, minus a $150 admin fee.',
    },
  })

  await payload.create({
    collection: 'trips',
    draft: false,
    data: {
      _status: 'published',
      title: 'Salkantay Trek to Machu Picchu',
      summary: 'Five days over the Salkantay pass, down through cloud forest to the back door of Machu Picchu. Booked through a partner operator; hosted by me. [Sample]',
      heroImage: img.salkantay.id,
      gallery: [img.salkantay.id, img.forest.id],
      startDate: '2027-06-14',
      endDate: '2027-06-21',
      price: 2450,
      currency: 'usd',
      groupMin: 8,
      groupMax: 16,
      region: 'andes',
      country: 'Peru',
      difficulty: 'challenging',
      destination: dest.cusco.id,
      status: 'open',
      bookingMode: 'partner',
      partner: { name: 'Partner Operator', url: 'https://example.com/your-partner-booking-link' },
      days: [
        { title: 'Cusco', altitudeM: 3400, lat: -13.5319, lng: -71.9675 },
        { title: 'Soraypampa & Humantay Lake', altitudeM: 4200, lat: -13.4214, lng: -72.5631 },
        { title: 'Salkantay Pass', altitudeM: 4630, lat: -13.3667, lng: -72.55 },
        { title: 'Down to Chaullay', altitudeM: 2900, lat: -13.2489, lng: -72.5689 },
        { title: 'Cloud forest to La Playa', altitudeM: 2100, lat: -13.1906, lng: -72.5486 },
        { title: 'Aguas Calientes', altitudeM: 2040, lat: -13.1547, lng: -72.5254 },
        { title: 'Machu Picchu', altitudeM: 2430, lat: -13.1631, lng: -72.545 },
      ],
      included: [{ text: 'Guides, cooks and pack horses' }, { text: 'Camping gear' }, { text: 'Machu Picchu entry & train back' }],
      excluded: [{ text: 'Flights' }, { text: 'Insurance' }],
    },
  })

  await payload.create({
    collection: 'trips',
    draft: false,
    data: {
      _status: 'published',
      title: 'Acatenango Volcano Weekend',
      summary: 'Overnight on Acatenango watching Volcán de Fuego erupt, with two slow days in Antigua either side. Enquire to join. [Sample]',
      heroImage: img.acatenango.id,
      startDate: '2027-02-12',
      endDate: '2027-02-15',
      price: 690,
      currency: 'usd',
      groupMin: 6,
      groupMax: 10,
      region: 'central-america',
      country: 'Guatemala',
      difficulty: 'challenging',
      destination: dest.antigua.id,
      status: 'open',
      bookingMode: 'enquiry',
      days: [
        { title: 'Antigua', altitudeM: 1530, lat: 14.5586, lng: -90.7295 },
        { title: 'Climb to base camp', altitudeM: 3600, lat: 14.5, lng: -90.876 },
        { title: 'Summit at sunrise', altitudeM: 3976, lat: 14.5009, lng: -90.8758 },
        { title: 'Back to Antigua', altitudeM: 1530, lat: 14.5586, lng: -90.7295 },
      ],
    },
  })

  await payload.create({
    collection: 'trips',
    draft: false,
    data: {
      _status: 'published',
      title: 'Patagonia: the W Trek',
      summary: 'Granite towers, glacier lakes and the famous Patagonian wind. Full details coming soon — join the interest list. [Sample]',
      heroImage: img.patagonia.id,
      startDate: '2027-11-03',
      endDate: '2027-11-11',
      price: 3650,
      currency: 'usd',
      groupMin: 8,
      groupMax: 14,
      region: 'patagonia',
      country: 'Chile',
      difficulty: 'moderate',
      destination: dest.torres.id,
      status: 'coming-soon',
      bookingMode: 'enquiry',
    },
  })

  payload.logger.info('Stories…')
  const posts = [
    {
      title: 'Crossing Thorong La: my Annapurna Circuit notes',
      kind: 'itinerary' as const,
      hero: img.annapurna.id,
      dest: dest.annapurna.id,
      region: 'himalaya' as const,
      country: 'Nepal',
      difficulty: 'strenuous' as const,
      handNote: 'worth every blister',
      excerpt: 'A day-by-day look at the Annapurna Circuit, with the altitude numbers that matter and the teahouses I’d sleep in again. [Sample post]',
      relatedTrip: anna.id,
      days: (anna.days ?? []).map(({ id: _id, ...d }) => d),
      body: `
This is **sample content** to show how a story looks. Write your own by opening the Studio, adding photos and rough notes, and pressing **Draft from photos + notes**.

## Why the Circuit

The Annapurna Circuit is a loop of contrasts: subtropical rice terraces at the start, high desert past Manang, and a pass at 5,416 m in the middle. Replace this with your own reason.

## Acclimatisation

Above 3,000 m, climb slowly. The rest day in Manang is not optional — walk high, sleep low.

## If you go

- Best seasons: add the months you recommend
- Permits: ACAP and TIMS — add the current cost
- Teahouses: book ahead in October.
`,
    },
    {
      title: 'Mardi Himal: the short trek with the big view',
      kind: 'guide' as const,
      hero: img.mardi.id,
      dest: dest.annapurna.id,
      region: 'himalaya' as const,
      country: 'Nepal',
      difficulty: 'moderate' as const,
      handNote: 'go for sunrise!',
      excerpt: 'Five days from Pokhara to a ridge facing Machhapuchhre. A great first Himalayan trek. [Sample post]',
      body: `
Sample guide. Replace with your own — the AI writer can draft a full guide from your notes.

## Overview

A short ridge trek from Pokhara with big mountain views for little time.

## Getting there

Add how you got from Pokhara to the trailhead.
`,
    },
    {
      title: 'Salkantay in the rainy season: what nobody tells you',
      kind: 'story' as const,
      hero: img.salkantay.id,
      dest: dest.cusco.id,
      region: 'andes' as const,
      country: 'Peru',
      difficulty: 'challenging' as const,
      handNote: 'pack two rain jackets',
      excerpt: 'Mud, cloud forest and a pass at 4,630 m. A story about doing Salkantay the wet way. [Sample post]',
      body: `Sample story. Delete or replace it from the Studio.`,
    },
    {
      title: 'A night on Acatenango, watching Fuego erupt',
      kind: 'story' as const,
      hero: img.acatenango.id,
      dest: dest.antigua.id,
      region: 'central-america' as const,
      country: 'Guatemala',
      difficulty: 'challenging' as const,
      handNote: 'bring every layer you own',
      excerpt: 'Freezing base camp, glowing lava, and the best sunrise of my life. [Sample post]',
      body: `Sample story. Delete or replace it from the Studio.`,
    },
    {
      title: 'What I pack for a teahouse trek',
      kind: 'gear' as const,
      hero: img.forest.id,
      region: 'himalaya' as const,
      country: 'Nepal',
      handNote: 'less is more',
      excerpt: 'My kit list for two weeks in Himalayan teahouses — and what stayed at the bottom of my bag. [Sample post]',
      body: `Sample gear post. Delete or replace it from the Studio.`,
    },
  ]

  for (const [i, p] of posts.entries()) {
    await payload.create({
      collection: 'posts',
      draft: false,
      data: {
        _status: 'published',
        title: p.title,
        kind: p.kind,
        excerpt: p.excerpt,
        handNote: p.handNote,
        heroImage: p.hero,
        gallery: [p.hero, img.hero.id, img.forest.id],
        content: rich(md(p.body)),
        region: p.region,
        country: p.country,
        difficulty: 'difficulty' in p ? p.difficulty : undefined,
        destination: 'dest' in p ? p.dest : undefined,
        days: 'days' in p ? p.days : undefined,
        relatedTrip: 'relatedTrip' in p ? p.relatedTrip : undefined,
        publishedAt: new Date(Date.now() - i * 9 * 86_400_000).toISOString(),
        featured: i === 0,
      },
    })
  }

  payload.logger.info('Done. Log in at /admin and change the seeded password.')
  process.exit(0)
}

try {
  await run()
} catch (err) {
  console.error(err)
  process.exit(1)
}

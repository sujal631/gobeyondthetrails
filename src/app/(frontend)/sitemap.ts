import type { MetadataRoute } from 'next'
import { getPayloadClient, siteUrl } from '@/lib/payload'

export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl()
  const payload = await getPayloadClient()
  const published = { _status: { equals: 'published' } } as const
  const [posts, trips, dests] = await Promise.all([
    payload.find({ collection: 'posts', where: published, limit: 1000, depth: 0, select: { slug: true, updatedAt: true } }),
    payload.find({ collection: 'trips', where: published, limit: 500, depth: 0, select: { slug: true, updatedAt: true } }),
    payload.find({ collection: 'destinations', where: { hidden: { not_equals: true } }, limit: 500, depth: 0, select: { slug: true, updatedAt: true } }),
  ])
  const statics = ['', '/journal', '/trips', '/destinations', '/about', '/work-with-me'].map((p) => ({ url: `${base}${p}` }))
  return [
    ...statics,
    ...posts.docs.map((d) => ({ url: `${base}/journal/${d.slug}`, lastModified: d.updatedAt })),
    ...trips.docs.map((d) => ({ url: `${base}/trips/${d.slug}`, lastModified: d.updatedAt })),
    ...dests.docs.map((d) => ({ url: `${base}/destinations/${d.slug}`, lastModified: d.updatedAt })),
  ]
}

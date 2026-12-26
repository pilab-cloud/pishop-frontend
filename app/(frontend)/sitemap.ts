import { getSiteBaseUrl } from '@/config/store.config'
import { client } from '@/lib/client'
import { HIDDEN_PRODUCT_TAG } from '@/lib/constants'
import config from '@payload-config'
import type { MetadataRoute } from 'next'
import { getPayload } from 'payload'

export const dynamic = 'force-dynamic'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getSiteBaseUrl()
  const now = new Date().toISOString()

  const entries: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, lastModified: now, changeFrequency: 'daily', priority: 1.0 },
    { url: `${baseUrl}/about`, lastModified: now, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${baseUrl}/contact`, lastModified: now, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${baseUrl}/blog`, lastModified: now, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${baseUrl}/docs`, lastModified: now, changeFrequency: 'monthly', priority: 0.5 },
  ]

  try {
    const collections = await client.getCollections({ page: 1, limit: 100 })
    for (const collection of collections) {
      if (!collection?.slug) continue
      entries.push({
        url: `${baseUrl}/collections/${collection.slug}`,
        lastModified: collection.updatedAt || now,
        changeFrequency: 'daily',
        priority: 0.8,
      })
    }
  } catch (error) {
    console.warn('[sitemap] Skipping collections (API unreachable):', error)
  }

  try {
    const limit = 100
    const maxPages = 10
    for (let page = 1; page <= maxPages; page++) {
      const products = await client.getProducts({ page, limit }, { isActive: true })
      if (!products || products.length === 0) break
      for (const product of products) {
        if (!product?.slug) continue
        if (product.tags?.includes(HIDDEN_PRODUCT_TAG)) continue
        entries.push({
          url: `${baseUrl}/product/${product.slug}`,
          lastModified: product.updatedAt || now,
          changeFrequency: 'daily',
          priority: 0.9,
        })
      }
      if (products.length < limit) break
    }
  } catch (error) {
    console.warn('[sitemap] Skipping products (API unreachable):', error)
  }

  try {
    const payload = await getPayload({ config })
    const [pages, posts] = await Promise.all([
      payload.find({
        collection: 'pages',
        overrideAccess: false,
        draft: false,
        depth: 0,
        limit: 1000,
        pagination: false,
        where: { _status: { equals: 'published' } },
        select: { slug: true, updatedAt: true },
      }),
      payload.find({
        collection: 'posts',
        overrideAccess: false,
        draft: false,
        depth: 0,
        limit: 1000,
        pagination: false,
        where: { _status: { equals: 'published' } },
        select: { slug: true, updatedAt: true },
      }),
    ])

    for (const doc of pages.docs || []) {
      if (!doc?.slug || doc.slug === 'home') continue
      entries.push({
        url: `${baseUrl}/${doc.slug}`,
        lastModified: doc.updatedAt || now,
        changeFrequency: 'weekly',
        priority: 0.6,
      })
    }

    for (const post of posts.docs || []) {
      if (!post?.slug) continue
      entries.push({
        url: `${baseUrl}/blog/${post.slug}`,
        lastModified: post.updatedAt || now,
        changeFrequency: 'weekly',
        priority: 0.7,
      })
    }
  } catch (error) {
    console.warn('[sitemap] Skipping CMS pages/posts (DB unreachable):', error)
  }

  return entries
}

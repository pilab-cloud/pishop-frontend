import 'server-only'

import { unstable_cache } from 'next/cache'

import { client } from '@/lib/client'
import { sanitizeProductImages } from '@/lib/hero-helpers'

const isLocalDev = () =>
  process.env.NODE_ENV !== 'production' &&
  /^http:\/\/(localhost|127\.0\.0\.1)\b/i.test(process.env.SITE_BASE_URL || '')

/**
 * Server-side catalog reads used by CMS blocks.
 *
 * The homepage renders several blocks, and each one used to hit the GraphQL
 * gateway on every request. Caching these read-only lookups removes that
 * per-request fan-out while still allowing product changes to be published
 * with `revalidateTag('products')`.
 */
export const getCachedProductsByIds = unstable_cache(
  async (ids: string[]) => {
    const products = await client.getProductsByIds(ids)
    const allowLocalhost = isLocalDev()
    return products.map((product) => sanitizeProductImages(product, allowLocalhost))
  },
  ['products-by-ids'],
  { revalidate: 300, tags: ['products'] },
)

export const getCachedProductBySlug = unstable_cache(
  async (slug: string) => {
    const product = await client.getProduct(slug)
    return product ? sanitizeProductImages(product, isLocalDev()) : null
  },
  ['product-by-slug'],
  { revalidate: 300, tags: ['products'] },
)

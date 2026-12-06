import 'server-only'

import { unstable_cache } from 'next/cache'

import { client } from '@/lib/client'

/**
 * Server-side catalog reads used by CMS blocks.
 *
 * The homepage renders several blocks, and each one used to hit the GraphQL
 * gateway on every request. Caching these read-only lookups removes that
 * per-request fan-out while still allowing product changes to be published
 * with `revalidateTag('products')`.
 */
export const getCachedProductsByIds = unstable_cache(
  (ids: string[]) => client.getProductsByIds(ids),
  ['products-by-ids'],
  { revalidate: 300, tags: ['products'] },
)

export const getCachedProductBySlug = unstable_cache(
  (slug: string) => client.getProduct(slug),
  ['product-by-slug'],
  { revalidate: 300, tags: ['products'] },
)

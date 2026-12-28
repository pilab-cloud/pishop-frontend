import 'server-only'

import config from '@payload-config'
import { unstable_cache } from 'next/cache'
import { getPayload } from 'payload'

import { getSiteBaseUrl } from '@/config/store.config'
import { client } from '@/lib/client'
import { HIDDEN_PRODUCT_TAG } from '@/lib/constants'
import {
  buildCollectionsSitemapEntries,
  buildPagesSitemapEntries,
  buildPostsSitemapEntries,
  buildProductsSitemapEntries,
  buildSitemapIndexEntries,
  computeProductShardCount,
  MAX_PRODUCT_SITEMAP_SHARDS,
  PRODUCTS_SITEMAP_PAGE_SIZE,
  PRODUCTS_SITEMAP_PAGES_PER_SHARD,
  SITEMAP_REVALIDATE_SECONDS,
  SITEMAP_TAGS,
  type SitemapCatalogRecord,
  type SitemapIndexEntry,
  type SitemapProductRecord,
  type SitemapUrlEntry,
} from '@/lib/sitemap'

export type SitemapLoadResult<T> = {
  entries: T[]
  cacheable: boolean
}

const CATALOG_PAGE_SIZE = 100
const MAX_CATALOG_PAGES = 10

const getCachedPagesEntries = unstable_cache(
  async (baseUrl: string): Promise<SitemapUrlEntry[]> => {
    const payload = await getPayload({ config })
    const results = await payload.find({
      collection: 'pages',
      overrideAccess: false,
      draft: false,
      depth: 0,
      limit: 1000,
      pagination: false,
      where: { _status: { equals: 'published' } },
      select: { slug: true, updatedAt: true },
    })

    const fallbackDate = new Date().toISOString()
    return buildPagesSitemapEntries(baseUrl, results.docs || [], fallbackDate)
  },
  ['sitemap-pages-entries'],
  {
    revalidate: SITEMAP_REVALIDATE_SECONDS,
    tags: [SITEMAP_TAGS.pages, 'pages'],
  },
)

const getCachedPostsEntries = unstable_cache(
  async (baseUrl: string): Promise<SitemapUrlEntry[]> => {
    const payload = await getPayload({ config })
    const results = await payload.find({
      collection: 'posts',
      overrideAccess: false,
      draft: false,
      depth: 0,
      limit: 1000,
      pagination: false,
      where: { _status: { equals: 'published' } },
      select: { slug: true, updatedAt: true },
    })

    const fallbackDate = new Date().toISOString()
    return buildPostsSitemapEntries(baseUrl, results.docs || [], fallbackDate)
  },
  ['sitemap-posts-entries'],
  {
    revalidate: SITEMAP_REVALIDATE_SECONDS,
    tags: [SITEMAP_TAGS.posts, 'posts'],
  },
)

async function fetchAllCatalogPages(
  fetcher: (pagination: { page: number; limit: number }) => Promise<SitemapCatalogRecord[]>,
): Promise<SitemapCatalogRecord[]> {
  const records: SitemapCatalogRecord[] = []
  for (let page = 1; page <= MAX_CATALOG_PAGES; page++) {
    const batch = await fetcher({ page, limit: CATALOG_PAGE_SIZE })
    if (!batch || batch.length === 0) break
    records.push(...batch)
    if (batch.length < CATALOG_PAGE_SIZE) break
  }
  return records
}

const getCachedCollectionsEntries = unstable_cache(
  async (baseUrl: string): Promise<SitemapUrlEntry[]> => {
    const [collections, categories] = await Promise.all([
      fetchAllCatalogPages((pagination) => client.getCollectionSitemapEntries(pagination)),
      fetchAllCatalogPages((pagination) => client.getCategorySitemapEntries(pagination)),
    ])

    const fallbackDate = new Date().toISOString()
    return buildCollectionsSitemapEntries(baseUrl, collections, categories, fallbackDate)
  },
  ['sitemap-collections-entries'],
  {
    revalidate: SITEMAP_REVALIDATE_SECONDS,
    tags: [SITEMAP_TAGS.collections, 'collections', 'categories'],
  },
)

const getCachedProductsShardEntries = unstable_cache(
  async (baseUrl: string, shard: number): Promise<SitemapUrlEntry[]> => {
    const startPage = (shard - 1) * PRODUCTS_SITEMAP_PAGES_PER_SHARD + 1
    const endPage = startPage + PRODUCTS_SITEMAP_PAGES_PER_SHARD - 1
    const collected: SitemapProductRecord[] = []

    for (let page = startPage; page <= endPage; page++) {
      const batch = await client.getProductSitemapBatch(
        { page, limit: PRODUCTS_SITEMAP_PAGE_SIZE },
        { isActive: true },
      )
      if (!batch || batch.length === 0) break
      collected.push(...batch)
      if (batch.length < PRODUCTS_SITEMAP_PAGE_SIZE) break
    }

    const fallbackDate = new Date().toISOString()
    return buildProductsSitemapEntries(baseUrl, collected, fallbackDate, HIDDEN_PRODUCT_TAG)
  },
  ['sitemap-products-shard-entries'],
  {
    revalidate: SITEMAP_REVALIDATE_SECONDS,
    tags: [SITEMAP_TAGS.products, 'products'],
  },
)

const getCachedProductShardCount = unstable_cache(
  async (): Promise<number> => {
    const indexedTotal = await client.getProductSitemapCount()
    if (indexedTotal !== null && indexedTotal > 0) {
      return computeProductShardCount(indexedTotal)
    }

    // Fallback when search-service is unavailable: probe shard boundaries via product-service.
    let shards = 1
    while (shards < MAX_PRODUCT_SITEMAP_SHARDS) {
      const probePage = shards * PRODUCTS_SITEMAP_PAGES_PER_SHARD + 1
      const probe = await client.getProductSitemapBatch(
        { page: probePage, limit: 1 },
        { isActive: true },
      )
      if (!probe || probe.length === 0) break
      shards++
    }
    return shards
  },
  ['sitemap-product-shard-count'],
  {
    revalidate: SITEMAP_REVALIDATE_SECONDS,
    tags: [SITEMAP_TAGS.products, 'products'],
  },
)

const getCachedCmsLatestTimestamps = unstable_cache(
  async (): Promise<{ pagesLastMod?: string; postsLastMod?: string }> => {
    const payload = await getPayload({ config })
    const [latestPage, latestPost] = await Promise.all([
      payload.find({
        collection: 'pages',
        overrideAccess: false,
        draft: false,
        depth: 0,
        limit: 1,
        sort: '-updatedAt',
        where: { _status: { equals: 'published' } },
        select: { updatedAt: true },
      }),
      payload.find({
        collection: 'posts',
        overrideAccess: false,
        draft: false,
        depth: 0,
        limit: 1,
        sort: '-updatedAt',
        where: { _status: { equals: 'published' } },
        select: { updatedAt: true },
      }),
    ])

    return {
      pagesLastMod: latestPage.docs[0]?.updatedAt || undefined,
      postsLastMod: latestPost.docs[0]?.updatedAt || undefined,
    }
  },
  ['sitemap-cms-latest-timestamps'],
  {
    revalidate: SITEMAP_REVALIDATE_SECONDS,
    tags: [SITEMAP_TAGS.index, SITEMAP_TAGS.pages, SITEMAP_TAGS.posts, 'pages', 'posts'],
  },
)

export async function loadPagesSitemap(): Promise<SitemapLoadResult<SitemapUrlEntry>> {
  const baseUrl = getSiteBaseUrl()
  try {
    const entries = await getCachedPagesEntries(baseUrl)
    return { entries, cacheable: true }
  } catch (error) {
    console.warn('[pages-sitemap] CMS unreachable, returning static storefront routes:', error)
    return {
      entries: buildPagesSitemapEntries(baseUrl, [], new Date().toISOString()),
      cacheable: false,
    }
  }
}

export async function loadPostsSitemap(): Promise<SitemapLoadResult<SitemapUrlEntry>> {
  const baseUrl = getSiteBaseUrl()
  try {
    const entries = await getCachedPostsEntries(baseUrl)
    return { entries, cacheable: true }
  } catch (error) {
    console.warn('[posts-sitemap] CMS unreachable, returning empty sitemap:', error)
    return { entries: [], cacheable: false }
  }
}

export async function loadCollectionsSitemap(): Promise<SitemapLoadResult<SitemapUrlEntry>> {
  const baseUrl = getSiteBaseUrl()
  try {
    const entries = await getCachedCollectionsEntries(baseUrl)
    return { entries, cacheable: true }
  } catch (error) {
    console.warn('[collections-sitemap] Catalog API unreachable, returning empty sitemap:', error)
    return { entries: [], cacheable: false }
  }
}

export async function loadProductsSitemap(
  shard = 1,
): Promise<SitemapLoadResult<SitemapUrlEntry>> {
  const baseUrl = getSiteBaseUrl()
  try {
    const entries = await getCachedProductsShardEntries(baseUrl, shard)
    return { entries, cacheable: true }
  } catch (error) {
    console.warn(
      `[products-sitemap] Catalog API unreachable for shard ${shard}, returning empty sitemap:`,
      error,
    )
    return { entries: [], cacheable: false }
  }
}

export async function loadProductShardCount(): Promise<{ count: number; cacheable: boolean }> {
  try {
    const count = await getCachedProductShardCount()
    return { count, cacheable: true }
  } catch (error) {
    console.warn('[sitemap-index] Catalog API unreachable for product shard count:', error)
    return { count: 1, cacheable: false }
  }
}

export async function loadSitemapIndex(): Promise<SitemapLoadResult<SitemapIndexEntry>> {
  const baseUrl = getSiteBaseUrl()
  let cacheable = true
  let productShardCount = 1
  let pagesLastMod: string | undefined
  let postsLastMod: string | undefined

  const [shardResult, cmsResult] = await Promise.allSettled([
    getCachedProductShardCount(),
    getCachedCmsLatestTimestamps(),
  ])

  if (shardResult.status === 'fulfilled') {
    productShardCount = shardResult.value
  } else {
    cacheable = false
    console.warn(
      '[sitemap-index] Catalog API unreachable for product shard count:',
      shardResult.reason,
    )
  }

  if (cmsResult.status === 'fulfilled') {
    pagesLastMod = cmsResult.value.pagesLastMod
    postsLastMod = cmsResult.value.postsLastMod
  } else {
    cacheable = false
    console.warn('[sitemap-index] CMS unreachable for latest timestamps:', cmsResult.reason)
  }

  const entries = buildSitemapIndexEntries(baseUrl, {
    productShardCount,
    pagesLastMod,
    postsLastMod,
  })

  return { entries, cacheable }
}

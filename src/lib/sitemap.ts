export type SitemapChangeFreq =
  | 'always'
  | 'hourly'
  | 'daily'
  | 'weekly'
  | 'monthly'
  | 'yearly'
  | 'never'

export type SitemapUrlEntry = {
  loc: string
  lastmod?: string | Date
  changefreq?: SitemapChangeFreq
  priority?: number
}

export type SitemapIndexEntry = {
  loc: string
  lastmod?: string | Date
}

export type SitemapCmsRecord = {
  slug?: string | null
  updatedAt?: string | null
}

export type SitemapCatalogRecord = {
  slug?: string | null
  updatedAt?: string | null
  isActive?: boolean | null
}

export type SitemapProductRecord = {
  slug?: string | null
  tags?: Array<string | null> | null
  updatedAt?: string | null
  isActive?: boolean | null
}

export const SITEMAP_HIDDEN_PRODUCT_TAG = 'nextjs-frontend-hidden'

export const SITEMAP_TAGS = {
  index: 'sitemap-index',
  pages: 'pages-sitemap',
  posts: 'posts-sitemap',
  collections: 'collections-sitemap',
  products: 'products-sitemap',
} as const

export const SITEMAP_REVALIDATE_SECONDS = 3600

/**
 * Keep each product sitemap GraphQL batch small enough that full product
 * documents stay comfortably below NATS's 1 MiB default MaxPayload limit.
 */
export const PRODUCTS_SITEMAP_PAGE_SIZE = 25

/**
 * Number of backend pages fetched per product sub-sitemap shard (40 * 25 = 1,000 URLs).
 * Keeps each sub-sitemap fast to generate and well below the 50,000 URL protocol limit.
 */
export const PRODUCTS_SITEMAP_PAGES_PER_SHARD = 40
export const PRODUCTS_PER_SITEMAP = PRODUCTS_SITEMAP_PAGE_SIZE * PRODUCTS_SITEMAP_PAGES_PER_SHARD

/**
 * Safety bound on product sub-sitemap shards (50 * 1,000 = 50,000 products).
 */
export const MAX_PRODUCT_SITEMAP_SHARDS = 50

export const SITEMAP_XML_HEADERS: Record<string, string> = {
  'Content-Type': 'application/xml; charset=utf-8',
  'Cache-Control': 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400',
}

export const SITEMAP_FALLBACK_HEADERS: Record<string, string> = {
  'Content-Type': 'application/xml; charset=utf-8',
  'Cache-Control': 'no-store',
}

const STATIC_STOREFRONT_PAGES: ReadonlyArray<{
  path: string
  changefreq: SitemapChangeFreq
  priority: number
}> = [
  { path: '/', changefreq: 'daily', priority: 1.0 },
  { path: '/collections', changefreq: 'daily', priority: 0.8 },
  { path: '/about', changefreq: 'monthly', priority: 0.6 },
  { path: '/contact', changefreq: 'monthly', priority: 0.6 },
  { path: '/blog', changefreq: 'weekly', priority: 0.7 },
  { path: '/docs', changefreq: 'monthly', priority: 0.5 },
]

export function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;')
}

export function formatLastMod(value?: string | Date | null): string | undefined {
  if (!value) return undefined
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return undefined
  return date.toISOString()
}

export function formatPriority(priority?: number): string | undefined {
  if (typeof priority !== 'number' || !Number.isFinite(priority)) return undefined
  const clamped = Math.min(1, Math.max(0, priority))
  return clamped.toFixed(1)
}

export function buildSitemapUrl(baseUrl: string, path: string): string {
  const normalizedBase = baseUrl.replace(/\/+$/, '')
  if (!path || path === '/') return `${normalizedBase}/`
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  return `${normalizedBase}${normalizedPath}`
}

export function computeProductShardCount(
  totalProducts: number,
  perShard = PRODUCTS_PER_SITEMAP,
): number {
  if (!Number.isFinite(totalProducts) || totalProducts <= 0) return 1
  if (!Number.isFinite(perShard) || perShard <= 0) return 1
  return Math.max(1, Math.min(MAX_PRODUCT_SITEMAP_SHARDS, Math.ceil(totalProducts / perShard)))
}

/**
 * Parses a product sub-sitemap chunk path parameter such as `"1.xml"` into a 1-based shard index.
 * Returns `null` for non-matching, non-positive, or out-of-range shard identifiers.
 */
export function parseProductShardParam(rawParam: string): number | null {
  const match = /^([1-9][0-9]*)\.xml$/i.exec(rawParam.trim())
  if (!match) return null
  const shard = Number.parseInt(match[1] ?? '', 10)
  if (!Number.isSafeInteger(shard) || shard < 1 || shard > MAX_PRODUCT_SITEMAP_SHARDS) {
    return null
  }
  return shard
}

export function buildProductSitemapIndexEntries(
  baseUrl: string,
  shardCount: number,
  lastmod?: string | Date,
): SitemapIndexEntry[] {
  const normalizedShards = Math.max(
    1,
    Math.min(MAX_PRODUCT_SITEMAP_SHARDS, Math.floor(shardCount || 1)),
  )

  if (normalizedShards === 1) {
    return [{ loc: buildSitemapUrl(baseUrl, '/products-sitemap.xml'), lastmod }]
  }

  return Array.from({ length: normalizedShards }, (_, index) => ({
    loc: buildSitemapUrl(baseUrl, `/products-sitemap/${index + 1}.xml`),
    lastmod,
  }))
}

/**
 * Returns the 1-based page number to query with `limit: 1` when probing whether
 * product shard `nextShard` (e.g. shard 2 -> item #1001) contains at least one product.
 */
export function getProductShardProbePage(
  nextShard: number,
  perShard = PRODUCTS_PER_SITEMAP,
): number {
  const normalizedShard = Math.max(1, Math.floor(nextShard || 1))
  const normalizedPerShard = Math.max(1, Math.floor(perShard || PRODUCTS_PER_SITEMAP))
  return (normalizedShard - 1) * normalizedPerShard + 1
}

export function buildSitemapIndexEntries(
  baseUrl: string,
  options: {
    productShardCount?: number
    includePosts?: boolean
    pagesLastMod?: string | Date
    postsLastMod?: string | Date
    collectionsLastMod?: string | Date
    productsLastMod?: string | Date
    fallbackLastMod?: string | Date
  } = {},
): SitemapIndexEntry[] {
  const fallback = options.fallbackLastMod
  const includePosts = options.includePosts ?? true
  const entries: SitemapIndexEntry[] = [
    {
      loc: buildSitemapUrl(baseUrl, '/pages-sitemap.xml'),
      lastmod: options.pagesLastMod ?? fallback,
    },
    ...(includePosts
      ? [
          {
            loc: buildSitemapUrl(baseUrl, '/posts-sitemap.xml'),
            lastmod: options.postsLastMod ?? fallback,
          },
        ]
      : []),
    {
      loc: buildSitemapUrl(baseUrl, '/collections-sitemap.xml'),
      lastmod: options.collectionsLastMod ?? fallback,
    },
    ...buildProductSitemapIndexEntries(
      baseUrl,
      options.productShardCount ?? 1,
      options.productsLastMod ?? fallback,
    ),
  ]

  return entries
}

export function buildPagesSitemapEntries(
  baseUrl: string,
  cmsPages: ReadonlyArray<SitemapCmsRecord>,
  fallbackDate: string,
): SitemapUrlEntry[] {
  const homeRecord = cmsPages.find((page) => page?.slug === 'home')
  const homeLastMod = formatLastMod(homeRecord?.updatedAt) ?? fallbackDate

  const entries: SitemapUrlEntry[] = STATIC_STOREFRONT_PAGES.map((route) => ({
    loc: buildSitemapUrl(baseUrl, route.path),
    lastmod: route.path === '/' ? homeLastMod : fallbackDate,
    changefreq: route.changefreq,
    priority: route.priority,
  }))

  const seen = new Set(entries.map((entry) => entry.loc))

  for (const page of cmsPages) {
    const slug = page?.slug?.trim().replace(/^\/+|\/+$/g, '')
    if (!slug || slug === 'home') continue
    const loc = buildSitemapUrl(baseUrl, `/${slug}`)
    if (seen.has(loc)) continue
    seen.add(loc)
    entries.push({
      loc,
      lastmod: formatLastMod(page.updatedAt) ?? fallbackDate,
      changefreq: 'weekly',
      priority: 0.6,
    })
  }

  return entries
}

export function buildPostsSitemapEntries(
  baseUrl: string,
  posts: ReadonlyArray<SitemapCmsRecord>,
  fallbackDate: string,
): SitemapUrlEntry[] {
  const entries: SitemapUrlEntry[] = []
  const seen = new Set<string>()

  for (const post of posts) {
    const slug = post?.slug?.trim().replace(/^\/+|\/+$/g, '')
    if (!slug) continue
    const loc = buildSitemapUrl(baseUrl, `/blog/${slug}`)
    if (seen.has(loc)) continue
    seen.add(loc)
    entries.push({
      loc,
      lastmod: formatLastMod(post.updatedAt) ?? fallbackDate,
      changefreq: 'weekly',
      priority: 0.7,
    })
  }

  return entries
}

export function buildCollectionsSitemapEntries(
  baseUrl: string,
  collections: ReadonlyArray<SitemapCatalogRecord>,
  categories: ReadonlyArray<SitemapCatalogRecord>,
  fallbackDate: string,
): SitemapUrlEntry[] {
  const entries: SitemapUrlEntry[] = []
  const seen = new Set<string>()

  for (const item of [...collections, ...categories]) {
    if (item?.isActive === false) continue
    const slug = item?.slug?.trim().replace(/^\/+|\/+$/g, '')
    if (!slug) continue
    const loc = buildSitemapUrl(baseUrl, `/collections/${slug}`)
    if (seen.has(loc)) continue
    seen.add(loc)
    entries.push({
      loc,
      lastmod: formatLastMod(item.updatedAt) ?? fallbackDate,
      changefreq: 'daily',
      priority: 0.8,
    })
  }

  return entries
}

export function buildProductsSitemapEntries(
  baseUrl: string,
  products: ReadonlyArray<SitemapProductRecord>,
  fallbackDate: string,
  hiddenTag = SITEMAP_HIDDEN_PRODUCT_TAG,
): SitemapUrlEntry[] {
  const entries: SitemapUrlEntry[] = []
  const seen = new Set<string>()

  for (const product of products) {
    if (product?.isActive === false) continue
    const slug = product?.slug?.trim().replace(/^\/+|\/+$/g, '')
    if (!slug) continue
    if (product.tags?.includes(hiddenTag)) continue
    const loc = buildSitemapUrl(baseUrl, `/product/${slug}`)
    if (seen.has(loc)) continue
    seen.add(loc)
    entries.push({
      loc,
      lastmod: formatLastMod(product.updatedAt) ?? fallbackDate,
      changefreq: 'daily',
      priority: 0.9,
    })
  }

  return entries
}

export function getLatestLastMod(
  entries: ReadonlyArray<{ lastmod?: string | Date }>,
): string | undefined {
  let latestMs = -Infinity
  let latestIso: string | undefined

  for (const entry of entries) {
    const iso = formatLastMod(entry.lastmod)
    if (!iso) continue
    const ms = Date.parse(iso)
    if (ms > latestMs) {
      latestMs = ms
      latestIso = iso
    }
  }

  return latestIso
}

export function buildSitemapIndexXml(entries: ReadonlyArray<SitemapIndexEntry>): string {
  const seen = new Set<string>()
  const nodes: string[] = []

  for (const entry of entries) {
    if (!entry.loc || seen.has(entry.loc)) continue
    seen.add(entry.loc)
    const lastmod = formatLastMod(entry.lastmod)
    const parts = [`    <loc>${escapeXml(entry.loc)}</loc>`]
    if (lastmod) {
      parts.push(`    <lastmod>${escapeXml(lastmod)}</lastmod>`)
    }
    nodes.push(`  <sitemap>\n${parts.join('\n')}\n  </sitemap>`)
  }

  const body = nodes.length > 0 ? `\n${nodes.join('\n')}\n` : '\n'
  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${body}</sitemapindex>\n`
}

export function buildUrlSetXml(entries: ReadonlyArray<SitemapUrlEntry>): string {
  const seen = new Set<string>()
  const nodes: string[] = []

  for (const entry of entries) {
    if (!entry.loc || seen.has(entry.loc)) continue
    seen.add(entry.loc)
    const parts = [`    <loc>${escapeXml(entry.loc)}</loc>`]
    const lastmod = formatLastMod(entry.lastmod)
    if (lastmod) {
      parts.push(`    <lastmod>${escapeXml(lastmod)}</lastmod>`)
    }
    if (entry.changefreq) {
      parts.push(`    <changefreq>${entry.changefreq}</changefreq>`)
    }
    const priority = formatPriority(entry.priority)
    if (priority) {
      parts.push(`    <priority>${priority}</priority>`)
    }
    nodes.push(`  <url>\n${parts.join('\n')}\n  </url>`)
  }

  const body = nodes.length > 0 ? `\n${nodes.join('\n')}\n` : '\n'
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${body}</urlset>\n`
}

export function createXmlResponse(
  xml: string,
  options: { status?: number; cacheable?: boolean } = {},
): Response {
  const { status = 200, cacheable = true } = options
  return new Response(xml, {
    status,
    headers: cacheable ? SITEMAP_XML_HEADERS : SITEMAP_FALLBACK_HEADERS,
  })
}

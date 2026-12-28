import assert from 'node:assert/strict'
import test from 'node:test'
import {
  buildCollectionsSitemapEntries,
  buildPagesSitemapEntries,
  buildPostsSitemapEntries,
  buildProductSitemapIndexEntries,
  buildProductsSitemapEntries,
  buildSitemapIndexEntries,
  buildSitemapIndexXml,
  buildUrlSetXml,
  computeProductShardCount,
  createXmlResponse,
  escapeXml,
  getLatestLastMod,
  getProductShardProbePage,
  parseProductShardParam,
  SITEMAP_HIDDEN_PRODUCT_TAG,
} from './sitemap.ts'

const BASE_URL = 'https://shop.pilab.hu/'
const FALLBACK = '2026-12-28T12:00:00.000Z'

test('escapeXml escapes all XML special characters', () => {
  assert.equal(
    escapeXml(`https://shop.pilab.hu/a?x=1&y="2"&z='3'<tag>`),
    'https://shop.pilab.hu/a?x=1&amp;y=&quot;2&quot;&amp;z=&apos;3&apos;&lt;tag&gt;',
  )
})

test('computeProductShardCount handles boundaries and caps shards', () => {
  assert.equal(computeProductShardCount(0, 1000), 1)
  assert.equal(computeProductShardCount(-5, 1000), 1)
  assert.equal(computeProductShardCount(1, 1000), 1)
  assert.equal(computeProductShardCount(1000, 1000), 1)
  assert.equal(computeProductShardCount(1001, 1000), 2)
  assert.equal(computeProductShardCount(2500, 1000), 3)
  assert.equal(computeProductShardCount(999_999, 1000), 50)
})

test('parseProductShardParam accepts positive integer xml chunks and rejects invalid values', () => {
  assert.equal(parseProductShardParam('1.xml'), 1)
  assert.equal(parseProductShardParam('12.xml'), 12)
  assert.equal(parseProductShardParam('50.xml'), 50)
  assert.equal(parseProductShardParam('0.xml'), null)
  assert.equal(parseProductShardParam('01.xml'), null)
  assert.equal(parseProductShardParam('-1.xml'), null)
  assert.equal(parseProductShardParam('51.xml'), null)
  assert.equal(parseProductShardParam('1'), null)
  assert.equal(parseProductShardParam('abc.xml'), null)
  assert.equal(parseProductShardParam('1.5.xml'), null)
})

test('buildProductSitemapIndexEntries uses single flat URL for 1 shard and numbered URLs for multiple shards', () => {
  assert.deepEqual(buildProductSitemapIndexEntries(BASE_URL, 1, FALLBACK), [
    { loc: 'https://shop.pilab.hu/products-sitemap.xml', lastmod: FALLBACK },
  ])

  assert.deepEqual(buildProductSitemapIndexEntries(BASE_URL, 3, FALLBACK), [
    { loc: 'https://shop.pilab.hu/products-sitemap/1.xml', lastmod: FALLBACK },
    { loc: 'https://shop.pilab.hu/products-sitemap/2.xml', lastmod: FALLBACK },
    { loc: 'https://shop.pilab.hu/products-sitemap/3.xml', lastmod: FALLBACK },
  ])
})

test('buildSitemapIndexEntries lists all sub-sitemaps with expected URLs and lastmod', () => {
  const entries = buildSitemapIndexEntries(BASE_URL, {
    productShardCount: 2,
    pagesLastMod: '2026-12-20T00:00:00.000Z',
    postsLastMod: '2026-12-21T00:00:00.000Z',
    collectionsLastMod: '2026-12-22T00:00:00.000Z',
    productsLastMod: '2026-12-23T00:00:00.000Z',
  })

  assert.deepEqual(
    entries.map((e) => e.loc),
    [
      'https://shop.pilab.hu/pages-sitemap.xml',
      'https://shop.pilab.hu/posts-sitemap.xml',
      'https://shop.pilab.hu/collections-sitemap.xml',
      'https://shop.pilab.hu/products-sitemap/1.xml',
      'https://shop.pilab.hu/products-sitemap/2.xml',
    ],
  )
  assert.equal(entries[0]?.lastmod, '2026-12-20T00:00:00.000Z')
  assert.equal(entries[3]?.lastmod, '2026-12-23T00:00:00.000Z')
})

test('buildSitemapIndexEntries omits posts-sitemap when includePosts is false', () => {
  const entries = buildSitemapIndexEntries(BASE_URL, {
    productShardCount: 2,
    includePosts: false,
    pagesLastMod: '2026-12-20T00:00:00.000Z',
    collectionsLastMod: '2026-12-22T00:00:00.000Z',
    productsLastMod: '2026-12-23T00:00:00.000Z',
  })

  assert.deepEqual(
    entries.map((e) => e.loc),
    [
      'https://shop.pilab.hu/pages-sitemap.xml',
      'https://shop.pilab.hu/collections-sitemap.xml',
      'https://shop.pilab.hu/products-sitemap/1.xml',
      'https://shop.pilab.hu/products-sitemap/2.xml',
    ],
  )
})

test('getProductShardProbePage computes 1-based item offset for limit=1 shard boundary probes', () => {
  assert.equal(getProductShardProbePage(1, 1000), 1)
  assert.equal(getProductShardProbePage(2, 1000), 1001)
  assert.equal(getProductShardProbePage(3, 1000), 2001)
})

test('buildPagesSitemapEntries includes static routes, applies home updatedAt, and deduplicates CMS slugs', () => {
  const entries = buildPagesSitemapEntries(
    BASE_URL,
    [
      { slug: 'home', updatedAt: '2026-12-25T10:00:00.000Z' },
      { slug: 'about', updatedAt: '2026-12-24T10:00:00.000Z' },
      { slug: 'privacy-policy', updatedAt: '2026-12-22T10:00:00.000Z' },
      { slug: '/shipping/', updatedAt: '2026-12-21T10:00:00.000Z' },
      { slug: '', updatedAt: '2026-12-21T10:00:00.000Z' },
    ],
    FALLBACK,
  )

  const locs = entries.map((e) => e.loc)
  assert.deepEqual(locs, [
    'https://shop.pilab.hu/',
    'https://shop.pilab.hu/collections',
    'https://shop.pilab.hu/about',
    'https://shop.pilab.hu/contact',
    'https://shop.pilab.hu/blog',
    'https://shop.pilab.hu/docs',
    'https://shop.pilab.hu/privacy-policy',
    'https://shop.pilab.hu/shipping',
  ])
  assert.equal(entries[0]?.lastmod, '2026-12-25T10:00:00.000Z')
  assert.equal(entries[6]?.lastmod, '2026-12-22T10:00:00.000Z')
})

test('buildPostsSitemapEntries maps published posts to /blog/[slug] and deduplicates', () => {
  const entries = buildPostsSitemapEntries(
    BASE_URL,
    [
      { slug: 'thinkpad-guide', updatedAt: '2026-12-10T08:00:00.000Z' },
      { slug: 'thinkpad-guide', updatedAt: '2026-12-11T08:00:00.000Z' },
      { slug: null, updatedAt: '2026-12-12T08:00:00.000Z' },
    ],
    FALLBACK,
  )

  assert.deepEqual(entries, [
    {
      loc: 'https://shop.pilab.hu/blog/thinkpad-guide',
      lastmod: '2026-12-10T08:00:00.000Z',
      changefreq: 'weekly',
      priority: 0.7,
    },
  ])
})

test('buildCollectionsSitemapEntries merges active collections and categories without duplicates', () => {
  const entries = buildCollectionsSitemapEntries(
    BASE_URL,
    [
      { slug: 'featured', isActive: true, updatedAt: '2026-12-15T00:00:00.000Z' },
      { slug: 'archived', isActive: false, updatedAt: '2026-12-15T00:00:00.000Z' },
    ],
    [
      { slug: 'laptops', isActive: true, updatedAt: '2026-12-16T00:00:00.000Z' },
      { slug: 'featured', isActive: true, updatedAt: '2026-12-17T00:00:00.000Z' },
      { slug: 'hidden-cat', isActive: false, updatedAt: '2026-12-18T00:00:00.000Z' },
    ],
    FALLBACK,
  )

  assert.deepEqual(
    entries.map((e) => e.loc),
    ['https://shop.pilab.hu/collections/featured', 'https://shop.pilab.hu/collections/laptops'],
  )
})

test('buildProductsSitemapEntries skips hidden, inactive, and duplicate products', () => {
  const entries = buildProductsSitemapEntries(
    BASE_URL,
    [
      { slug: 'thinkpad-x1', isActive: true, tags: ['laptop'], updatedAt: '2026-12-20T00:00:00.000Z' },
      {
        slug: 'secret-item',
        isActive: true,
        tags: [SITEMAP_HIDDEN_PRODUCT_TAG],
        updatedAt: '2026-12-20T00:00:00.000Z',
      },
      { slug: 'inactive-item', isActive: false, tags: [], updatedAt: '2026-12-20T00:00:00.000Z' },
      { slug: 'thinkpad-x1', isActive: true, tags: [], updatedAt: '2026-12-21T00:00:00.000Z' },
    ],
    FALLBACK,
  )

  assert.deepEqual(entries, [
    {
      loc: 'https://shop.pilab.hu/product/thinkpad-x1',
      lastmod: '2026-12-20T00:00:00.000Z',
      changefreq: 'daily',
      priority: 0.9,
    },
  ])
})

test('buildSitemapIndexXml and buildUrlSetXml produce valid sitemaps.org XML', () => {
  const indexXml = buildSitemapIndexXml([
    { loc: 'https://shop.pilab.hu/pages-sitemap.xml', lastmod: FALLBACK },
    { loc: 'https://shop.pilab.hu/pages-sitemap.xml', lastmod: FALLBACK },
    { loc: 'https://shop.pilab.hu/products-sitemap.xml' },
  ])

  assert.match(indexXml, /^<\?xml version="1\.0" encoding="UTF-8"\?>/)
  assert.match(indexXml, /<sitemapindex xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/)
  assert.equal((indexXml.match(/<sitemap>/g) || []).length, 2)
  assert.match(indexXml, /<loc>https:\/\/shop\.pilab\.hu\/pages-sitemap\.xml<\/loc>/)
  assert.match(indexXml, /<lastmod>2026-12-28T12:00:00\.000Z<\/lastmod>/)

  const urlSetXml = buildUrlSetXml([
    {
      loc: 'https://shop.pilab.hu/product/a&b',
      lastmod: FALLBACK,
      changefreq: 'daily',
      priority: 0.9,
    },
  ])

  assert.match(urlSetXml, /<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/)
  assert.match(urlSetXml, /<loc>https:\/\/shop\.pilab\.hu\/product\/a&amp;b<\/loc>/)
  assert.match(urlSetXml, /<changefreq>daily<\/changefreq>/)
  assert.match(urlSetXml, /<priority>0\.9<\/priority>/)
})

test('getLatestLastMod returns the most recent valid ISO timestamp', () => {
  assert.equal(
    getLatestLastMod([
      { lastmod: '2026-12-10T00:00:00.000Z' },
      { lastmod: 'not-a-date' },
      { lastmod: '2026-12-27T15:30:00.000Z' },
      { lastmod: '2026-12-15T00:00:00.000Z' },
    ]),
    '2026-12-27T15:30:00.000Z',
  )
  assert.equal(getLatestLastMod([]), undefined)
})

test('createXmlResponse sets application/xml content type and appropriate cache headers', () => {
  const cached = createXmlResponse('<urlset/>')
  assert.equal(cached.status, 200)
  assert.equal(cached.headers.get('content-type'), 'application/xml; charset=utf-8')
  assert.match(cached.headers.get('cache-control') || '', /s-maxage=3600/)

  const fallback = createXmlResponse('<urlset/>', { cacheable: false })
  assert.equal(fallback.headers.get('cache-control'), 'no-store')
})

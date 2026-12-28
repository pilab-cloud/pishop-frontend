import assert from 'node:assert/strict'
import test from 'node:test'
import type { Product } from './client/types.ts'
import {
  buildBreadcrumbJsonLd,
  buildProductJsonLd,
  buildProductMetadata,
  buildProductOgMetaTags,
  extractGtin,
  formatSeoPrice,
  resolveProductAvailability,
  resolveProductBrand,
  resolveProductCondition,
  resolveProductImageUrl,
  safeJsonLd,
} from './product-seo.ts'

const BASE_CONTEXT = {
  baseUrl: 'https://shop.pilab.hu',
  storeName: 'PiShop',
  defaultCurrency: 'HUF',
  ogLocale: 'hu_HU',
  twitterCreator: '@pilab',
  now: new Date('2026-12-28T12:00:00.000Z'),
}

function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: 'prod-1',
    sku: 'LEN-X1C-G10',
    name: 'Lenovo ThinkPad X1 Carbon Gen 10 16GB',
    slug: 'lenovo-thinkpad-x1-carbon-g10',
    shortDescription: '<p>Ultralight <strong>business laptop</strong> in great shape.</p>',
    description: '<p>Full specs and warranty included.</p>',
    basePrice: { amount: 249900, currencyCode: 'HUF' },
    compareAtPrice: { amount: 299900, currencyCode: 'HUF' },
    isActive: true,
    images: [
      {
        id: 'img-1',
        url: 'https://cdn.pilab.hu/products/x1-front.jpg',
        altText: 'ThinkPad front view',
        width: 1200,
        height: 900,
      },
      {
        id: 'img-2',
        url: '/media/x1-side.jpg',
        altText: 'ThinkPad side view',
      },
    ],
    inventory: {
      trackQuantity: true,
      quantity: 3,
      allowBackorder: false,
      barcode: '0196380123456',
    },
    specifications: [
      { key: 'cpu', label: 'Processor', value: 'Intel Core i7-1265U' },
      { key: 'memory', label: 'RAM', value: '16', unit: 'GB' },
      { key: 'condition', label: 'Condition', value: 'kivalo' },
      { key: 'stock', label: 'Stock', value: '3' },
    ],
    category: {
      id: 'cat-2',
      name: 'Business Laptops',
      slug: 'business-laptops',
      children: [],
      products: [],
      isActive: true,
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
      parent: {
        id: 'cat-1',
        name: 'Laptops',
        slug: 'laptops',
        children: [],
        products: [],
        isActive: true,
        createdAt: '2026-01-01T00:00:00Z',
        updatedAt: '2026-01-01T00:00:00Z',
      },
    },
    tags: ['laptop', 'business'],
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-12-20T00:00:00Z',
    ...overrides,
  }
}

test('resolveProductImageUrl preserves absolute URLs, resolves relative paths, and filters unsafe URLs', () => {
  assert.equal(
    resolveProductImageUrl('https://cdn.pilab.hu/a.jpg', 'https://shop.pilab.hu'),
    'https://cdn.pilab.hu/a.jpg',
  )
  assert.equal(
    resolveProductImageUrl('/media/a.jpg', 'https://shop.pilab.hu/'),
    'https://shop.pilab.hu/media/a.jpg',
  )
  assert.equal(resolveProductImageUrl('http://localhost:8080/a.jpg', 'https://shop.pilab.hu'), null)
  assert.equal(
    resolveProductImageUrl('http://localhost:8080/a.jpg', 'https://shop.pilab.hu', true),
    'http://localhost:8080/a.jpg',
  )
  assert.equal(resolveProductImageUrl('javascript:alert(1)', 'https://shop.pilab.hu'), null)
  assert.equal(resolveProductImageUrl('data:image/png;base64,abc', 'https://shop.pilab.hu'), null)
})

test('formatSeoPrice converts minor units to major units cleanly', () => {
  assert.equal(formatSeoPrice(249900, 'HUF'), '249900')
  assert.equal(formatSeoPrice(39900, 'EUR'), '399.00')
  assert.equal(formatSeoPrice(1999, 'USD'), '19.99')
})

test('resolveProductBrand uses spec, tag, known hardware name, then store fallback', () => {
  assert.equal(
    resolveProductBrand(
      makeProduct({ specifications: [{ key: 'brand', label: 'Brand', value: 'CustomCo' }] }),
      'PiShop',
    ),
    'CustomCo',
  )
  assert.equal(resolveProductBrand(makeProduct(), 'PiShop'), 'Lenovo')
  assert.equal(
    resolveProductBrand(makeProduct({ name: 'Generic USB-C Cable', tags: [] }), 'PiShop'),
    'PiShop',
  )
})

test('resolveProductCondition maps Hungarian grades and standard condition tags', () => {
  assert.deepEqual(resolveProductCondition(makeProduct()), {
    schemaCondition: 'https://schema.org/RefurbishedCondition',
    ogCondition: 'refurbished',
  })
  assert.deepEqual(
    resolveProductCondition(
      makeProduct({ specifications: [{ key: 'condition', label: 'Condition', value: 'bazar' }] }),
    ),
    {
      schemaCondition: 'https://schema.org/UsedCondition',
      ogCondition: 'used',
    },
  )
  assert.deepEqual(
    resolveProductCondition(makeProduct({ specifications: [], tags: ['new'] })),
    {
      schemaCondition: 'https://schema.org/NewCondition',
      ogCondition: 'new',
    },
  )
})

test('resolveProductAvailability handles untracked, in-stock, backorder, and out-of-stock', () => {
  assert.equal(
    resolveProductAvailability(true, { trackQuantity: false, allowBackorder: false }).schemaAvailability,
    'https://schema.org/InStock',
  )
  assert.equal(
    resolveProductAvailability(true, { trackQuantity: true, quantity: 0, allowBackorder: true })
      .schemaAvailability,
    'https://schema.org/BackOrder',
  )
  assert.equal(
    resolveProductAvailability(true, { trackQuantity: true, quantity: 0, allowBackorder: false })
      .schemaAvailability,
    'https://schema.org/OutOfStock',
  )
  assert.equal(resolveProductAvailability(false).schemaAvailability, 'https://schema.org/OutOfStock')
})

test('extractGtin recognizes valid GTIN-8/12/13/14 digits', () => {
  assert.deepEqual(extractGtin(makeProduct()), { field: 'gtin13', value: '0196380123456' })
  assert.equal(
    extractGtin(makeProduct({ inventory: { trackQuantity: false, allowBackorder: false, barcode: 'ABC-123' } })),
    null,
  )
})

test('buildProductMetadata sets canonical, OG, Twitter, clean description, and absolute image URLs', () => {
  const product = makeProduct()
  const metadata = buildProductMetadata(product, BASE_CONTEXT)

  assert.equal(metadata.title, product.name)
  assert.equal(metadata.description, 'Ultralight business laptop in great shape.')
  assert.equal(
    metadata.alternates?.canonical,
    'https://shop.pilab.hu/product/lenovo-thinkpad-x1-carbon-g10',
  )

  const ogImages = metadata.openGraph?.images as Array<{
    url: string
    width: number
    height: number
    type?: string
  }>
  assert.match(
    ogImages[0]?.url || '',
    /^https:\/\/shop\.pilab\.hu\/product\/lenovo-thinkpad-x1-carbon-g10\/og\.png\?v=/,
  )
  assert.equal(ogImages[0]?.width, 1200)
  assert.equal(ogImages[0]?.height, 630)
  assert.equal(ogImages[0]?.type, 'image/png')
  assert.equal(metadata.openGraph?.siteName, 'PiShop')
  assert.equal(metadata.openGraph?.locale, 'hu_HU')
  assert.equal('type' in (metadata.openGraph ?? {}), false)
  assert.equal((metadata.twitter as { card?: string })?.card, 'summary_large_image')
  assert.equal((metadata.robots as Record<string, unknown>)?.['max-image-preview'], 'large')
  assert.equal((metadata.robots as Record<string, unknown>)?.['max-snippet'], -1)
})

test('buildProductJsonLd falls back to dynamic og.png when product has no valid images', () => {
  const product = makeProduct({ images: [] })
  const jsonLd = buildProductJsonLd(product, BASE_CONTEXT) as unknown as { image: string[] }
  assert.match(
    jsonLd.image[0] || '',
    /^https:\/\/shop\.pilab\.hu\/product\/lenovo-thinkpad-x1-carbon-g10\/og\.png\?v=/,
  )
})

test('buildProductOgMetaTags emits standard product:* properties with major-unit price', () => {
  const tags = buildProductOgMetaTags(makeProduct(), BASE_CONTEXT)
  const map = Object.fromEntries(tags.map((t) => [t.property, t.content]))

  assert.equal(map['og:type'], 'product')
  assert.equal(map['product:price:amount'], '249900')
  assert.equal(map['product:price:currency'], 'HUF')
  assert.equal(map['product:availability'], 'in stock')
  assert.equal(map['product:condition'], 'refurbished')
  assert.equal(map['product:brand'], 'Lenovo')
  assert.equal(map['product:retailer_item_id'], 'LEN-X1C-G10')
  assert.equal(map['product:category'], 'Business Laptops')
})

test('buildProductJsonLd emits Google Merchant Listing fields and omits aggregateRating when no reviews exist', () => {
  const jsonLd = buildProductJsonLd(makeProduct(), BASE_CONTEXT) as unknown as Record<
    string,
    unknown
  >

  assert.equal(jsonLd['@type'], 'Product')
  assert.equal(jsonLd.sku, 'LEN-X1C-G10')
  assert.equal(jsonLd.gtin13, '0196380123456')
  assert.equal(jsonLd.itemCondition, 'https://schema.org/RefurbishedCondition')
  assert.equal(jsonLd.category, 'Laptops > Business Laptops')
  assert.deepEqual(jsonLd.brand, { '@type': 'Brand', name: 'Lenovo' })
  assert.deepEqual(jsonLd.image, [
    'https://cdn.pilab.hu/products/x1-front.jpg',
    'https://shop.pilab.hu/media/x1-side.jpg',
  ])
  assert.equal('aggregateRating' in jsonLd, false)
  assert.equal('review' in jsonLd, false)

  const offer = jsonLd.offers as Record<string, unknown>
  assert.equal(offer['@type'], 'Offer')
  assert.equal(offer.price, '249900')
  assert.equal(offer.priceCurrency, 'HUF')
  assert.equal(offer.priceValidUntil, '2027-12-28')
  assert.equal(offer.availability, 'https://schema.org/InStock')

  // Price >= 50,000 HUF threshold -> free shipping
  const shipping = offer.shippingDetails as { shippingRate: { value: number; currency: string } }
  assert.equal(shipping.shippingRate.value, 0)
  assert.equal(shipping.shippingRate.currency, 'HUF')

  // Lower-priced item below threshold uses configured shipping rate
  const cheapJsonLd = buildProductJsonLd(
    makeProduct({ basePrice: { amount: 9990, currencyCode: 'HUF' }, compareAtPrice: undefined }),
    BASE_CONTEXT,
  ) as unknown as { offers: { shippingDetails: { shippingRate: { value: number } } } }
  assert.equal(cheapJsonLd.offers.shippingDetails.shippingRate.value, 1490)

  const returnPolicy = offer.hasMerchantReturnPolicy as { merchantReturnDays: number }
  assert.equal(returnPolicy.merchantReturnDays, 14)

  // Strikethrough compareAtPrice included
  const specs = offer.priceSpecification as Array<{ priceType?: string; price: string }>
  assert.equal(specs.length, 2)
  assert.equal(specs[1]?.priceType, 'https://schema.org/StrikethroughPrice')
  assert.equal(specs[1]?.price, '299900')
})

test('buildProductJsonLd emits aggregateRating and review automatically when real review data exists', () => {
  const product = makeProduct({
    rating: { ratingValue: 4.8, reviewCount: 25 },
    reviews: [
      {
        authorName: 'Kovács Péter',
        ratingValue: 5,
        title: 'Excellent laptop',
        body: '<p>Runs silently and looks brand new.</p>',
        createdAt: '2026-12-10T10:00:00Z',
      },
    ],
  })

  const jsonLd = buildProductJsonLd(product, BASE_CONTEXT) as unknown as Record<string, unknown>
  assert.deepEqual(jsonLd.aggregateRating, {
    '@type': 'AggregateRating',
    ratingValue: 4.8,
    bestRating: 5,
    worstRating: 1,
    reviewCount: 25,
  })
  const reviews = jsonLd.review as Array<Record<string, unknown>>
  assert.equal(reviews.length, 1)
  assert.equal(reviews[0]?.reviewBody, 'Runs silently and looks brand new.')
  assert.equal(reviews[0]?.datePublished, '2026-12-10')
})

test('buildProductJsonLd uses AggregateOffer when multiple active variants exist', () => {
  const product = makeProduct({
    variants: [
      {
        id: 'v1',
        sku: 'LEN-X1-16',
        slug: '16gb',
        name: '16GB RAM',
        price: { amount: 249900, currencyCode: 'HUF' },
        isActive: true,
        images: [],
        options: [],
        createdAt: '2026-01-01T00:00:00Z',
        updatedAt: '2026-01-01T00:00:00Z',
      },
      {
        id: 'v2',
        sku: 'LEN-X1-32',
        slug: '32gb',
        name: '32GB RAM',
        price: { amount: 299900, currencyCode: 'HUF' },
        isActive: true,
        images: [],
        options: [],
        createdAt: '2026-01-01T00:00:00Z',
        updatedAt: '2026-01-01T00:00:00Z',
      },
    ],
  })

  const jsonLd = buildProductJsonLd(product, BASE_CONTEXT) as unknown as Record<string, unknown>
  const offers = jsonLd.offers as Record<string, unknown>
  assert.equal(offers['@type'], 'AggregateOffer')
  assert.equal(offers.lowPrice, '249900')
  assert.equal(offers.highPrice, '299900')
  assert.equal(offers.offerCount, 2)
})

test('buildBreadcrumbJsonLd and safeJsonLd produce valid XSS-safe JSON-LD', () => {
  const breadcrumbs = buildBreadcrumbJsonLd(
    [
      { name: 'Laptops', href: '/collections/laptops' },
      { name: 'ThinkPad <X1>', href: '/product/x1' },
    ],
    'https://shop.pilab.hu/',
  )

  const list = breadcrumbs.itemListElement as unknown as Array<{ position: number; item: string }>
  assert.equal(list.length, 3)
  assert.equal(list[0]?.item, 'https://shop.pilab.hu/')
  assert.equal(list[2]?.item, 'https://shop.pilab.hu/product/x1')

  const serialized = safeJsonLd(breadcrumbs)
  assert.equal(serialized.includes('<'), false)
  assert.equal(serialized.includes('\\u003cX1>'), true)
})

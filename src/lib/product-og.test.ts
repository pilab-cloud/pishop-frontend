import assert from 'node:assert/strict'
import test from 'node:test'
import type { Product } from './client/types.ts'
import { buildProductOgCardData, formatOgMoney, pickProductOgSpecs } from './product-og.ts'

function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: 'prod-1',
    sku: 'LEN-X1C-G10',
    name: 'Lenovo ThinkPad X1 Carbon Gen 10 14" FHD Touch',
    slug: 'lenovo-thinkpad-x1-carbon-g10',
    basePrice: { amount: 249900, currencyCode: 'HUF' },
    compareAtPrice: { amount: 299900, currencyCode: 'HUF' },
    isActive: true,
    images: [{ id: 'img-1', url: 'https://cdn.pilab.hu/x1.jpg' }],
    inventory: { trackQuantity: true, quantity: 4, allowBackorder: false },
    specifications: [
      { key: 'cpu', label: 'CPU', value: 'Intel Core i7-1265U' },
      { key: 'memory', label: 'RAM', value: '16', unit: 'GB' },
      { key: 'storage', label: 'SSD', value: '512', unit: 'GB NVMe' },
      { key: 'screenSize', label: 'Screen', value: '14"' },
      { key: 'condition', label: 'Condition', value: 'kivalo' },
      { key: 'warranty', label: 'Warranty', value: '2', unit: 'year' },
      { key: 'stock', label: 'Stock', value: '4' },
    ],
    category: {
      id: 'cat-1',
      name: 'Üzleti laptopok',
      slug: 'uzleti-laptopok',
      children: [],
      products: [],
      isActive: true,
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
    },
    tags: ['laptop'],
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-12-28T00:00:00Z',
    ...overrides,
  }
}

test('formatOgMoney formats HUF whole units and EUR/USD decimals', () => {
  const huf = formatOgMoney(249900, 'HUF', 'hu')
  assert.match(huf, /249\s?900/)
  assert.match(huf, /Ft/)

  const eur = formatOgMoney(39900, 'EUR', 'en')
  assert.match(eur, /399\.00/)
})

test('pickProductOgSpecs prioritizes highlight specs, localizes labels/conditions, and hides internal keys', () => {
  const huSpecs = pickProductOgSpecs(makeProduct(), 'hu', 6)
  assert.equal(huSpecs.length, 6)
  assert.deepEqual(huSpecs[0], { label: 'Processzor', value: 'Intel Core i7-1265U' })
  assert.deepEqual(huSpecs[1], { label: 'Memória', value: '16 GB' })
  assert.deepEqual(huSpecs[4], { label: 'Állapot', value: 'Kiváló' })
  assert.deepEqual(huSpecs[5], { label: 'Garancia', value: '2 év' })
  assert.equal(
    huSpecs.some((s) => s.label.toLowerCase() === 'stock'),
    false,
  )

  const enSpecs = pickProductOgSpecs(makeProduct(), 'en', 6)
  assert.deepEqual(enSpecs[0], { label: 'Processor', value: 'Intel Core i7-1265U' })
  assert.deepEqual(enSpecs[4], { label: 'Condition', value: 'Excellent' })
  assert.deepEqual(enSpecs[5], { label: 'Warranty', value: '2 yr' })
})

test('pickProductOgSpecs backfills with options and weight when specs are sparse', () => {
  const specs = pickProductOgSpecs(
    makeProduct({
      specifications: [{ key: 'ports', label: 'Ports', value: 'USB-C, HDMI' }],
      options: [{ name: 'Color', values: ['Black', 'Silver'] }],
      weight: 1120,
    }),
    'en',
    6,
  )

  assert.deepEqual(specs, [
    { label: 'Ports', value: 'USB-C, HDMI' },
    { label: 'Color', value: 'Black, Silver' },
    { label: 'Weight', value: '1.12 kg' },
  ])
})

test('buildProductOgCardData builds complete card data with discount, availability, specs, and optional rating', () => {
  const card = buildProductOgCardData(
    makeProduct({ rating: { ratingValue: 4.9, reviewCount: 18 } }),
    { storeName: 'PiShop', locale: 'hu' },
  )

  assert.equal(card.brand, 'Lenovo')
  assert.equal(card.category, 'Üzleti laptopok')
  assert.equal(card.discountPercent, 17)
  assert.equal(card.availabilityTone, 'inStock')
  assert.equal(card.availabilityLabel, 'Raktáron')
  assert.equal(card.specs.length, 6)
  assert.ok(card.compareAtFormatted)
  assert.deepEqual(card.rating, { value: '4.9', count: 18 })
})

test('buildProductOgCardData handles out-of-stock and backorder states cleanly', () => {
  const backorder = buildProductOgCardData(
    makeProduct({ inventory: { trackQuantity: true, quantity: 0, allowBackorder: true } }),
    { storeName: 'PiShop', locale: 'en' },
  )
  assert.equal(backorder.availabilityTone, 'backorder')
  assert.equal(backorder.availabilityLabel, 'Backorder')

  const oos = buildProductOgCardData(
    makeProduct({ inventory: { trackQuantity: true, quantity: 0, allowBackorder: false } }),
    { storeName: 'PiShop', locale: 'en' },
  )
  assert.equal(oos.availabilityTone, 'outOfStock')
  assert.equal(oos.availabilityLabel, 'Out of Stock')
})

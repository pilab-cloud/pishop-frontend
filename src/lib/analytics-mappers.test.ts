import assert from 'node:assert/strict'
import test from 'node:test'
import {
  cartItemToGaItem,
  cartToGaPayload,
  isAnalyticsDebugEnabled,
  orderToPurchasePayload,
  productToGaItem,
} from './analytics-mappers.ts'

test('productToGaItem maps brand, category, discount, variant, and list fields', () => {
  const item = productToGaItem(
    {
      id: 'prod-1',
      name: 'ThinkPad X1 Carbon',
      basePrice: { amount: 250000, currencyCode: 'HUF' },
      compareAtPrice: { amount: 300000, currencyCode: 'HUF' },
      category: { name: 'Laptops' },
      specifications: [{ key: 'brand', value: 'Lenovo' }],
    },
    { quantity: 2, variant: '16GB / 512GB', index: 3, listId: 'laptops', listName: 'Laptops' },
  )

  assert.deepEqual(item, {
    item_id: 'prod-1',
    item_name: 'ThinkPad X1 Carbon',
    item_brand: 'Lenovo',
    item_category: 'Laptops',
    item_variant: '16GB / 512GB',
    price: 250000,
    discount: 50000,
    quantity: 2,
    index: 3,
    item_list_id: 'laptops',
    item_list_name: 'Laptops',
  })
})

test('productToGaItem omits discount when compareAtPrice is not higher than price', () => {
  const item = productToGaItem({
    id: 'prod-2',
    name: 'USB-C Dock',
    basePrice: { amount: 19990, currencyCode: 'HUF' },
    compareAtPrice: { amount: 19990, currencyCode: 'HUF' },
    collections: [{ name: 'Accessories' }],
  })

  assert.equal(item.discount, undefined)
  assert.equal(item.item_category, 'Accessories')
})

test('cartItemToGaItem prefers line unitPrice and extracts coupon code', () => {
  const item = cartItemToGaItem({
    product: {
      id: 'prod-3',
      name: 'Dell Latitude',
      basePrice: { amount: 200000, currencyCode: 'HUF' },
    },
    variant: { name: 'Grade A' },
    quantity: 1,
    unitPrice: { amount: 180000, currencyCode: 'HUF' },
    appliedDiscounts: [{ couponCode: 'SAVE10' }],
  })

  assert.equal(item.price, 180000)
  assert.equal(item.item_variant, 'Grade A')
  assert.equal(item.coupon, 'SAVE10')
})

test('cartToGaPayload aggregates totals, currency, deduplicated coupons, and item indexes', () => {
  const payload = cartToGaPayload({
    id: 'cart-1',
    items: [
      {
        product: { id: 'p1', name: 'Mouse', basePrice: { amount: 5000, currencyCode: 'HUF' } },
        quantity: 2,
        unitPrice: { amount: 5000, currencyCode: 'HUF' },
      },
    ],
    totals: {
      total: { amount: 9000, currencyCode: 'HUF' },
    },
    appliedCoupons: [{ couponCode: 'WELCOME10' }, { couponCode: 'WELCOME10' }],
  })

  assert.equal(payload.currency, 'HUF')
  assert.equal(payload.value, 9000)
  assert.equal(payload.coupon, 'WELCOME10')
  assert.equal(payload.items.length, 1)
  assert.equal(payload.items[0].index, 0)
})

test('orderToPurchasePayload builds GA4 purchase payload without PII', () => {
  const payload = orderToPurchasePayload({
    id: 'ord-1',
    orderNumber: 'ORD-00042',
    totals: {
      currency: 'HUF',
      total: { amount: 121990, currencyCode: 'HUF' },
      tax: { amount: 25930 },
      shipping: { amount: 1990 },
    },
    appliedCoupons: [{ couponCode: 'FIRST20' }],
    items: [
      {
        product: { id: 'p9', name: 'Monitor', basePrice: { amount: 125000, currencyCode: 'HUF' } },
        quantity: 1,
        unitPrice: { amount: 120000, currencyCode: 'HUF' },
      },
    ],
  })

  assert.deepEqual(payload, {
    transaction_id: 'ORD-00042',
    currency: 'HUF',
    value: 121990,
    tax: 25930,
    shipping: 1990,
    coupon: 'FIRST20',
    items: [
      {
        item_id: 'p9',
        item_name: 'Monitor',
        price: 120000,
        quantity: 1,
        index: 0,
      },
    ],
  })
  assert.equal('customerEmail' in payload, false)
})

test('isAnalyticsDebugEnabled detects env flag and query param', () => {
  assert.equal(isAnalyticsDebugEnabled({ NEXT_PUBLIC_GA_DEBUG: 'true' }, ''), true)
  assert.equal(isAnalyticsDebugEnabled({}, '?ga_debug=1'), true)
  assert.equal(isAnalyticsDebugEnabled({}, '?foo=bar&ga_debug=true'), true)
  assert.equal(isAnalyticsDebugEnabled({}, '?foo=bar'), false)
})

test('orderToPurchasePayload falls back to order.id when orderNumber is blank and uppercases currency', () => {
  const payload = orderToPurchasePayload({
    id: 'ord-fallback-99',
    orderNumber: '   ',
    totals: {
      currency: 'huf',
      total: { amount: 15000, currencyCode: 'huf' },
    },
    items: [
      {
        product: { id: 'p1', name: 'Cable', basePrice: { amount: 15000, currencyCode: 'huf' } },
        quantity: 1,
        unitPrice: { amount: 15000, currencyCode: 'huf' },
      },
    ],
  })
  assert.equal(payload.transaction_id, 'ord-fallback-99')
  assert.equal(payload.currency, 'HUF')
  assert.equal(payload.value, 15000)
})

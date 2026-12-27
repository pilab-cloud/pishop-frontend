import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  resolveHeroBadge,
  resolveHeroHeading,
  resolveHeroSummary,
  sanitizeProductImages,
  sanitizeStorefrontImageUrl,
} from './hero-helpers.ts'

describe('hero-helpers', () => {
  it('never duplicates the first word of overrideTitle as kicker', () => {
    const heading = resolveHeroHeading(
      { name: 'Lenovo ThinkPad T580', category: null },
      'Sony WH-1000XM5',
      'Featured',
    )
    assert.deepEqual(heading, {
      kicker: 'Featured',
      title: 'Sony WH-1000XM5',
    })
  })

  it('uses product category as kicker and suppresses kicker when identical to title', () => {
    assert.deepEqual(
      resolveHeroHeading({ name: 'ThinkPad X1', category: { name: 'Laptops' } }, null, 'Featured'),
      { kicker: 'Laptops', title: 'ThinkPad X1' },
    )
    assert.deepEqual(
      resolveHeroHeading({ name: 'Laptops', category: { name: 'laptops' } }, null, 'Featured'),
      { kicker: null, title: 'Laptops' },
    )
  })

  it('keeps formatted price when badgeText ends with colon or has no digits', () => {
    assert.deepEqual(resolveHeroBadge('Best price:', '241 990 Ft', 'Best price:'), {
      label: 'Best price:',
      price: '241 990 Ft',
    })
    assert.deepEqual(resolveHeroBadge('Special offer', '99 990 Ft', 'Best price:'), {
      label: 'Special offer',
      price: '99 990 Ft',
    })
    assert.deepEqual(resolveHeroBadge('', '120 000 Ft', 'Best price:'), {
      label: 'Best price:',
      price: '120 000 Ft',
    })
  })

  it('omits duplicate price when badgeText already contains digits without trailing colon', () => {
    assert.deepEqual(resolveHeroBadge('Save 30% today', '241 990 Ft', 'Best price:'), {
      label: 'Save 30% today',
      price: null,
    })
  })

  it('summarizes Furbify bullet-list descriptions cleanly without internal SKU/stock labels', () => {
    const summary = resolveHeroSummary({
      product: {
        name: 'Lenovo ThinkPad L13 Gen 3',
        description: `Műszaki adatok:
- Márka: Lenovo
- Modell: ThinkPad L13 Gen 3
- Termékkód: 15240666
- Készlet: Utolsó darab
- Esztétikai állapot: Nagyon jó`,
      },
    })
    assert.equal(summary, 'Lenovo · ThinkPad L13 Gen 3 · Nagyon jó')
  })

  it('suppresses mismatched product spec list when overrideTitle changes the product', () => {
    const summary = resolveHeroSummary({
      product: {
        name: 'Lenovo ThinkPad T580',
        description: `Műszaki adatok:
- Márka: Lenovo
- Modell: ThinkPad T580`,
      },
      overrideTitle: 'Sony WH-1000XM5',
    })
    assert.equal(summary, '')
  })

  it('prefers overrideDescription and strips HTML cleanly', () => {
    const summary = resolveHeroSummary({
      product: {
        name: 'Lenovo ThinkPad T580',
        description: 'Old description',
      },
      overrideTitle: 'Sony WH-1000XM5',
      overrideDescription: '<p>Industry-leading<br/>noise cancellation.</p>',
    })
    assert.equal(summary, 'Industry-leading noise cancellation.')
  })

  it('filters localhost image URLs unless allowLocalhost is true', () => {
    assert.equal(
      sanitizeStorefrontImageUrl('http://localhost:8085/media/files/abc.png', false),
      null,
    )
    assert.equal(
      sanitizeStorefrontImageUrl('http://127.0.0.1:8085/media/files/abc.png', false),
      null,
    )
    assert.equal(
      sanitizeStorefrontImageUrl('http://localhost:8085/media/files/abc.png', true),
      'http://localhost:8085/media/files/abc.png',
    )
    assert.equal(
      sanitizeStorefrontImageUrl('https://shop.pilab.hu/media/files/abc.png', false),
      'https://shop.pilab.hu/media/files/abc.png',
    )
    assert.equal(sanitizeStorefrontImageUrl('/api/media/file/logo.jpg', false), '/api/media/file/logo.jpg')
    assert.equal(sanitizeStorefrontImageUrl('   ', false), null)
  })

  it('promotes valid gallery image by stripping localhost URLs when allowLocalhost is false', () => {
    const product = {
      name: 'Lenovo ThinkPad X1 Yoga Gen 6',
      images: [
        { url: 'http://localhost:8085/media/files/stale.png' },
        { url: 'https://imagedelivery.net/account/valid-id/ProductViewPop' },
      ],
    }

    const sanitized = sanitizeProductImages(product, false)
    assert.deepEqual(sanitized.images, [
      { url: 'https://imagedelivery.net/account/valid-id/ProductViewPop' },
    ])

    const kept = sanitizeProductImages(product, true)
    assert.equal(kept, product)
    assert.equal(kept.images.length, 2)
  })
})

import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import {
  categoriesToOptions,
  collectionToOption,
  filterOptions,
  formatMoney,
  moveValue,
  parseMultiValue,
  productToOption,
  serializeMultiValue,
  toggleValue,
  withUnresolved,
} from './options.ts'

describe('productToOption', () => {
  it('shows price and sku with the first image', () => {
    const option = productToOption({
      id: 'p1',
      name: 'Phone X',
      slug: 'phone-x',
      sku: 'PX-1',
      basePrice: { amount: 199, currencyCode: 'EUR' },
      images: [{ url: 'https://img/1.jpg' }, { url: 'https://img/2.jpg' }],
    })
    assert.equal(option.value, 'p1')
    assert.equal(option.imageUrl, 'https://img/1.jpg')
    assert.match(option.subtitle ?? '', /199/)
    assert.match(option.subtitle ?? '', /PX-1/)
    assert.equal(option.muted, false)
  })

  it('flags sales and inactive products', () => {
    const option = productToOption({
      id: 'p2',
      name: '',
      slug: 'fallback-name',
      isActive: false,
      basePrice: { amount: 10, currencyCode: 'EUR' },
      compareAtPrice: { amount: 20, currencyCode: 'EUR' },
    })
    assert.equal(option.title, 'fallback-name')
    assert.equal(option.badge, 'Sale')
    assert.equal(option.muted, true)
    assert.equal(option.imageUrl, undefined)
  })
})

describe('formatMoney', () => {
  it('handles missing and unknown currencies', () => {
    assert.equal(formatMoney(null), '')
    assert.equal(formatMoney({ amount: 5, currencyCode: 'NOPE!' }), '5 NOPE!')
  })
})

describe('categoriesToOptions', () => {
  const cats = [
    { id: 'c', name: 'Cases', slug: 'cases', parent: { id: 'a' } },
    { id: 'a', name: 'Accessories', slug: 'accessories' },
    { id: 'b', name: 'Phones', slug: 'phones', isActive: false },
    { id: 'd', name: 'Chargers', slug: 'chargers', parent: { id: 'a' } },
    { id: 'o', name: 'Orphan', slug: 'orphan', parent: { id: 'missing' } },
  ]

  it('orders parents before children and shows the path', () => {
    const options = categoriesToOptions(cats)
    const slugs = options.map((o) => o.value)
    assert.deepEqual(slugs, ['accessories', 'cases', 'chargers', 'orphan', 'phones'])
    assert.equal(options[1].depth, 1)
    assert.equal(options[1].subtitle, 'Accessories')
    assert.equal(options.find((o) => o.value === 'phones')?.muted, true)
  })

  it('survives parent cycles', () => {
    const options = categoriesToOptions([
      { id: 'x', name: 'X', slug: 'x', parent: { id: 'y' } },
      { id: 'y', name: 'Y', slug: 'y', parent: { id: 'x' } },
    ])
    assert.deepEqual(options.map((o) => o.value).sort(), ['x', 'y'])
  })
})

describe('filterOptions', () => {
  const options = [
    collectionToOption({ id: '1', name: 'Téli akció', slug: 'teli-akcio' }),
    collectionToOption({ id: '2', name: 'Summer sale', slug: 'summer-sale' }),
  ]

  it('ignores accents and case and requires every word', () => {
    assert.deepEqual(filterOptions(options, 'TELI').map((o) => o.value), ['teli-akcio'])
    assert.deepEqual(filterOptions(options, 'summer sale').map((o) => o.value), ['summer-sale'])
    assert.deepEqual(filterOptions(options, 'summer akcio'), [])
  })

  it('returns everything for an empty query', () => {
    assert.equal(filterOptions(options, '  ').length, 2)
  })
})

describe('multi value format', () => {
  it('round-trips the legacy comma separated format', () => {
    assert.deepEqual(parseMultiValue('phones, cases ,phones,'), ['phones', 'cases'])
    assert.equal(serializeMultiValue(['a', 'b', 'a']), 'a,b')
    assert.deepEqual(parseMultiValue(undefined), [])
    assert.deepEqual(parseMultiValue(['x', ' y ']), ['x', 'y'])
  })

  it('toggles and reorders', () => {
    assert.deepEqual(toggleValue(['a', 'b'], 'a'), ['b'])
    assert.deepEqual(toggleValue(['a'], 'b'), ['a', 'b'])
    assert.deepEqual(moveValue(['a', 'b', 'c'], 0, 2), ['b', 'c', 'a'])
    assert.deepEqual(moveValue(['a', 'b', 'c'], 2, 99), ['a', 'b', 'c'])
    assert.deepEqual(moveValue(['a'], 5, 0), ['a'])
  })
})

describe('withUnresolved', () => {
  it('keeps deleted catalog entries visible instead of dropping them', () => {
    const rows = withUnresolved(['p1', 'gone'], [{ value: 'p1', title: 'Phone' }])
    assert.equal(rows[0].title, 'Phone')
    assert.equal(rows[1].value, 'gone')
    assert.equal(rows[1].muted, true)
  })
})

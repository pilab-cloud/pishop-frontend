import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import {
  buildCatalogUrl,
  catalogQueryToSearchInput,
  clearAllCatalogFilters,
  countActiveFilters,
  DEFAULT_PAGE_SIZE,
  getPaginationRange,
  listActiveFilterChips,
  parseCatalogQuery,
  removeFilterChip,
  searchParamsToRecord,
  setRangeParam,
  toggleMultiValueParam,
} from './catalog-query.ts'

describe('catalog-filters', () => {
  it('round-trips repeated values containing commas, quotes, and Hungarian accents', () => {
    const params = new URLSearchParams()
    params.append('pf_screenSize', '14" (35,5 cm)')
    params.append('pf_screenSize', '15,6" (39,6 cm)')
    params.append('pf_cpuGeneration', '12. Generáció')
    params.append('brand', 'Lenovo')
    params.append('brand', 'HP')
    params.set('pmin_year', '2021')
    params.set('pmax_year', '2024')
    params.set('minPrice', '200000')
    params.set('maxPrice', '500000')
    params.set('inStock', 'true')
    params.set('sort', 'price_low_to_high')
    params.set('page', '3')
    params.set('limit', '48')

    const parsed = parseCatalogQuery(searchParamsToRecord(params))
    assert.deepEqual(parsed.properties.screenSize, ['14" (35,5 cm)', '15,6" (39,6 cm)'])
    assert.deepEqual(parsed.properties.cpuGeneration, ['12. Generáció'])
    assert.deepEqual(parsed.brands, ['Lenovo', 'HP'])
    assert.deepEqual(parsed.propertyRanges.year, { min: 2021, max: 2024 })
    assert.equal(parsed.minPrice, 200000)
    assert.equal(parsed.maxPrice, 500000)
    assert.equal(parsed.inStock, true)
    assert.equal(parsed.sort, 'price_low_to_high')
    assert.equal(parsed.page, 3)
    assert.equal(parsed.limit, 48)
    assert.equal(countActiveFilters(parsed), 8)

    const url = buildCatalogUrl('/collections/laptops', parsed)
    const reparsed = parseCatalogQuery(searchParamsToRecord(new URLSearchParams(url.split('?')[1])))
    assert.deepEqual(reparsed, parsed)
  })

  it('omits default page=1 and limit=24 from serialized URLs', () => {
    const state = parseCatalogQuery({ page: '1', limit: String(DEFAULT_PAGE_SIZE) })
    assert.equal(buildCatalogUrl('/collections/laptops', state), '/collections/laptops')
  })

  it('resets page to 1 when toggling filters, setting ranges, removing chips, or clearing', () => {
    const base = parseCatalogQuery({ page: '4', pf_memory: ['16GB'], sort: 'newest' })
    const toggled = toggleMultiValueParam(base, 'pf_memory', '32GB')
    assert.equal(toggled.page, 1)
    assert.deepEqual(toggled.properties.memory, ['16GB', '32GB'])

    const untoggled = toggleMultiValueParam(toggled, 'pf_memory', '16GB')
    assert.deepEqual(untoggled.properties.memory, ['32GB'])

    const ranged = setRangeParam(base, 'year', 2022, 2024)
    assert.equal(ranged.page, 1)
    assert.deepEqual(ranged.propertyRanges.year, { min: 2022, max: 2024 })

    const chips = listActiveFilterChips(ranged)
    assert.equal(chips.length, 2)
    const afterRemove = removeFilterChip(ranged, chips[0])
    assert.equal(afterRemove.page, 1)
    assert.equal(afterRemove.properties.memory, undefined)

    const cleared = clearAllCatalogFilters(ranged)
    assert.equal(cleared.page, 1)
    assert.equal(cleared.sort, 'newest')
    assert.equal(countActiveFilters(cleared), 0)
  })

  it('maps catalog state into ProductSearchInput cleanly', () => {
    const state = parseCatalogQuery({
      pf_memory: ['16GB', '32GB'],
      pmin_year: '2022',
      brand: 'Lenovo',
      minPrice: '300000',
      inStock: 'true',
      sort: 'price_high_to_low',
      page: '2',
      limit: '24',
    })
    const input = catalogQueryToSearchInput(state, { kind: 'category', slug: 'laptops' })
    assert.equal(input.category, 'laptops')
    assert.deepEqual(input.brands, ['Lenovo'])
    assert.equal(input.priceMin, 300000)
    assert.equal(input.inStock, true)
    assert.equal(input.sortBy, 'PRICE_HIGH_TO_LOW')
    assert.deepEqual(input.pagination, { page: 2, limit: 24 })
    assert.equal(input.properties?.length, 2)
  })

  it('builds windowed pagination ranges with ellipses', () => {
    assert.deepEqual(getPaginationRange(1, 0), [])
    assert.deepEqual(getPaginationRange(1, 5), [1, 2, 3, 4, 5])
    assert.deepEqual(getPaginationRange(1, 11), [1, 2, 'ellipsis', 11])
    assert.deepEqual(getPaginationRange(6, 11), [1, 'ellipsis', 5, 6, 7, 'ellipsis', 11])
    assert.deepEqual(getPaginationRange(11, 11), [1, 'ellipsis', 10, 11])
    assert.deepEqual(getPaginationRange(2, 11), [1, 2, 3, 'ellipsis', 11])
    assert.deepEqual(getPaginationRange(10, 11), [1, 'ellipsis', 9, 10, 11])
  })
})

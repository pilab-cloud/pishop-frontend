export const DEFAULT_PAGE_SIZE = 24
export const PAGE_SIZE_OPTIONS = [24, 48] as const

export type RawSearchParams = Record<string, string | string[] | undefined>

export type CatalogQueryState = {
  q?: string
  category?: string
  minPrice?: number
  maxPrice?: number
  inStock: boolean
  brands: string[]
  properties: Record<string, string[]>
  propertyRanges: Record<string, { min?: number; max?: number }>
  sort?: string
  page: number
  limit: number
}

export type CatalogRef = {
  kind: 'collection' | 'category' | 'all'
  slug: string
}

export type ActiveFilterChip =
  | { id: string; kind: 'category'; value: string }
  | { id: string; kind: 'brand'; value: string }
  | { id: string; kind: 'inStock' }
  | { id: string; kind: 'priceRange'; min?: number; max?: number }
  | { id: string; kind: 'propertyValue'; key: string; value: string }
  | { id: string; kind: 'propertyRange'; key: string; min?: number; max?: number }

const COLLECTION_SORT_MAP: Record<string, { sortBy: string; sortOrder?: string }> = {
  newest: { sortBy: 'NEWEST' },
  price_high_to_low: { sortBy: 'PRICE_HIGH_TO_LOW' },
  price_low_to_high: { sortBy: 'PRICE_LOW_TO_HIGH' },
  best_selling: { sortBy: 'BEST_SELLING' },
  oldest: { sortBy: 'OLDEST' },
  alphabetical: { sortBy: 'ALPHABETICAL' },
  relevance: { sortBy: 'RELEVANCE' },
}

const VALID_PROP_KEY = /^[a-zA-Z0-9_-]+$/

function firstString(value: string | string[] | undefined): string | undefined {
  if (typeof value === 'string') return value
  if (Array.isArray(value) && typeof value[0] === 'string') return value[0]
  return undefined
}

function allStrings(value: string | string[] | undefined): string[] {
  if (typeof value === 'string') {
    const trimmed = value.trim()
    return trimmed ? [trimmed] : []
  }
  if (Array.isArray(value)) {
    const out: string[] = []
    const seen = new Set<string>()
    for (const item of value) {
      if (typeof item !== 'string') continue
      const trimmed = item.trim()
      if (!trimmed || seen.has(trimmed)) continue
      seen.add(trimmed)
      out.push(trimmed)
    }
    return out
  }
  return []
}

function parseFiniteNumber(raw: string | undefined): number | undefined {
  if (!raw) return undefined
  const trimmed = raw.trim()
  if (!trimmed) return undefined
  const parsed = Number(trimmed)
  return Number.isFinite(parsed) ? parsed : undefined
}

function parsePositiveInt(raw: string | undefined, fallback: number): number {
  const num = parseFiniteNumber(raw)
  if (num === undefined) return fallback
  const intVal = Math.floor(num)
  return intVal >= 1 ? intVal : fallback
}

function parseLimit(raw: string | undefined): number {
  const parsed = parsePositiveInt(raw, DEFAULT_PAGE_SIZE)
  return (PAGE_SIZE_OPTIONS as readonly number[]).includes(parsed) ? parsed : DEFAULT_PAGE_SIZE
}

/**
 * Parses Next.js `searchParams` into a structured catalog query state using
 * repeated params for multi-select values so commas/quotes in specs
 * (e.g. `14" (35,5 cm)`) round-trip losslessly.
 */
export function parseCatalogQuery(raw: RawSearchParams): CatalogQueryState {
  const q = firstString(raw.q)?.trim() || undefined
  const category = firstString(raw.category)?.trim() || undefined
  const minPrice = parseFiniteNumber(firstString(raw.minPrice))
  const maxPrice = parseFiniteNumber(firstString(raw.maxPrice))
  const inStock = firstString(raw.inStock) === 'true'
  const brands = allStrings(raw.brand)
  const sort = firstString(raw.sort)?.trim() || undefined
  const page = parsePositiveInt(firstString(raw.page), 1)
  const limit = parseLimit(firstString(raw.limit))

  const properties: Record<string, string[]> = {}
  const propertyRanges: Record<string, { min?: number; max?: number }> = {}

  for (const [paramKey, paramValue] of Object.entries(raw)) {
    if (paramKey.startsWith('pf_')) {
      const propKey = paramKey.slice(3)
      if (!VALID_PROP_KEY.test(propKey)) continue
      const values = allStrings(paramValue)
      if (values.length > 0) {
        properties[propKey] = values
      }
      continue
    }

    if (paramKey.startsWith('pmin_')) {
      const propKey = paramKey.slice(5)
      if (!VALID_PROP_KEY.test(propKey)) continue
      const min = parseFiniteNumber(firstString(paramValue))
      if (min !== undefined) {
        propertyRanges[propKey] = { ...propertyRanges[propKey], min }
      }
      continue
    }

    if (paramKey.startsWith('pmax_')) {
      const propKey = paramKey.slice(5)
      if (!VALID_PROP_KEY.test(propKey)) continue
      const max = parseFiniteNumber(firstString(paramValue))
      if (max !== undefined) {
        propertyRanges[propKey] = { ...propertyRanges[propKey], max }
      }
    }
  }

  return {
    q,
    category,
    minPrice,
    maxPrice,
    inStock,
    brands,
    properties,
    propertyRanges,
    sort,
    page,
    limit,
  }
}

export function searchParamsToRecord(searchParams: {
  forEach: (cb: (value: string, key: string) => void) => void
}): RawSearchParams {
  const record: RawSearchParams = {}
  searchParams.forEach((value, key) => {
    const existing = record[key]
    if (existing === undefined) {
      record[key] = value
    } else if (Array.isArray(existing)) {
      existing.push(value)
    } else {
      record[key] = [existing, value]
    }
  })
  return record
}

export type CatalogSearchInputLike = {
  query?: string
  category?: string
  collection?: string
  brands?: string[]
  properties?: Array<{ key: string; values?: string[]; min?: number; max?: number }>
  priceMin?: number
  priceMax?: number
  inStock?: boolean
  sortBy?: string
  sortOrder?: string
  pagination: { page: number; limit: number }
}

export function catalogQueryToSearchInput(
  state: CatalogQueryState,
  ref?: CatalogRef,
): CatalogSearchInputLike {
  const properties: Array<{ key: string; values?: string[]; min?: number; max?: number }> = []
  const propKeys = new Set([
    ...Object.keys(state.properties),
    ...Object.keys(state.propertyRanges),
  ])

  for (const key of propKeys) {
    const values = state.properties[key]
    const range = state.propertyRanges[key]
    const entry: { key: string; values?: string[]; min?: number; max?: number } = { key }
    if (values && values.length > 0) entry.values = values
    if (range?.min !== undefined) entry.min = range.min
    if (range?.max !== undefined) entry.max = range.max
    if (entry.values?.length || entry.min !== undefined || entry.max !== undefined) {
      properties.push(entry)
    }
  }

  const normalizedSortKey = state.sort?.toLowerCase()
  const mappedSort = normalizedSortKey ? COLLECTION_SORT_MAP[normalizedSortKey] : undefined

  return {
    ...(state.q ? { query: state.q } : {}),
    ...(ref?.kind === 'collection' ? { collection: ref.slug } : {}),
    ...(ref?.kind === 'category' ? { category: ref.slug } : {}),
    ...(state.category ? { category: state.category } : {}),
    ...(state.brands.length > 0 ? { brands: state.brands } : {}),
    ...(properties.length > 0 ? { properties } : {}),
    ...(state.minPrice !== undefined ? { priceMin: Math.round(state.minPrice) } : {}),
    ...(state.maxPrice !== undefined ? { priceMax: Math.round(state.maxPrice) } : {}),
    ...(state.inStock ? { inStock: true } : {}),
    ...(mappedSort ? { sortBy: mappedSort.sortBy } : {}),
    ...(mappedSort?.sortOrder ? { sortOrder: mappedSort.sortOrder } : {}),
    pagination: { page: state.page, limit: state.limit },
  }
}

export function buildCatalogUrl(
  basePath: string,
  state: CatalogQueryState,
  overrides: Partial<CatalogQueryState> = {},
): string {
  const next: CatalogQueryState = {
    ...state,
    ...overrides,
  }
  const params = new URLSearchParams()

  if (next.q) params.set('q', next.q)
  if (next.category) params.set('category', next.category)
  if (next.minPrice !== undefined) params.set('minPrice', String(next.minPrice))
  if (next.maxPrice !== undefined) params.set('maxPrice', String(next.maxPrice))
  if (next.inStock) params.set('inStock', 'true')

  for (const brand of next.brands) {
    params.append('brand', brand)
  }

  const sortedPropKeys = Object.keys(next.properties).sort()
  for (const key of sortedPropKeys) {
    if (!VALID_PROP_KEY.test(key)) continue
    for (const value of next.properties[key] || []) {
      params.append(`pf_${key}`, value)
    }
  }

  const sortedRangeKeys = Object.keys(next.propertyRanges).sort()
  for (const key of sortedRangeKeys) {
    if (!VALID_PROP_KEY.test(key)) continue
    const range = next.propertyRanges[key]
    if (!range) continue
    if (range.min !== undefined) params.set(`pmin_${key}`, String(range.min))
    if (range.max !== undefined) params.set(`pmax_${key}`, String(range.max))
  }

  if (next.sort) params.set('sort', next.sort)
  if (next.limit && next.limit !== DEFAULT_PAGE_SIZE) params.set('limit', String(next.limit))
  if (next.page > 1) params.set('page', String(next.page))

  const query = params.toString()
  return query ? `${basePath}?${query}` : basePath
}

export function toggleMultiValueParam(
  state: CatalogQueryState,
  param: 'brand' | `pf_${string}`,
  value: string,
): CatalogQueryState {
  if (param === 'brand') {
    const exists = state.brands.includes(value)
    const brands = exists
      ? state.brands.filter((item) => item !== value)
      : [...state.brands, value]
    return { ...state, brands, page: 1 }
  }

  const propKey = param.slice(3)
  const current = state.properties[propKey] || []
  const exists = current.includes(value)
  const updated = exists ? current.filter((item) => item !== value) : [...current, value]
  const properties = { ...state.properties }
  if (updated.length > 0) {
    properties[propKey] = updated
  } else {
    delete properties[propKey]
  }
  return { ...state, properties, page: 1 }
}

export function setRangeParam(
  state: CatalogQueryState,
  propKey: string,
  min?: number,
  max?: number,
): CatalogQueryState {
  const propertyRanges = { ...state.propertyRanges }
  if (min !== undefined || max !== undefined) {
    propertyRanges[propKey] = { min, max }
  } else {
    delete propertyRanges[propKey]
  }
  return { ...state, propertyRanges, page: 1 }
}

export function removeFilterChip(
  state: CatalogQueryState,
  chip: ActiveFilterChip,
): CatalogQueryState {
  switch (chip.kind) {
    case 'category':
      return { ...state, category: undefined, page: 1 }
    case 'brand':
      return toggleMultiValueParam(state, 'brand', chip.value)
    case 'inStock':
      return { ...state, inStock: false, page: 1 }
    case 'priceRange':
      return { ...state, minPrice: undefined, maxPrice: undefined, page: 1 }
    case 'propertyValue':
      return toggleMultiValueParam(state, `pf_${chip.key}`, chip.value)
    case 'propertyRange':
      return setRangeParam(state, chip.key, undefined, undefined)
  }
}

export function clearAllCatalogFilters(state: CatalogQueryState): CatalogQueryState {
  return {
    ...state,
    category: undefined,
    minPrice: undefined,
    maxPrice: undefined,
    inStock: false,
    brands: [],
    properties: {},
    propertyRanges: {},
    page: 1,
  }
}

export function countActiveFilters(state: CatalogQueryState): number {
  let count = 0
  if (state.category) count++
  if (state.minPrice !== undefined || state.maxPrice !== undefined) count++
  if (state.inStock) count++
  count += state.brands.length
  for (const values of Object.values(state.properties)) {
    count += values.length
  }
  for (const range of Object.values(state.propertyRanges)) {
    if (range.min !== undefined || range.max !== undefined) count++
  }
  return count
}

export function listActiveFilterChips(state: CatalogQueryState): ActiveFilterChip[] {
  const chips: ActiveFilterChip[] = []
  if (state.category) {
    chips.push({ id: `category:${state.category}`, kind: 'category', value: state.category })
  }
  if (state.minPrice !== undefined || state.maxPrice !== undefined) {
    chips.push({
      id: 'priceRange',
      kind: 'priceRange',
      min: state.minPrice,
      max: state.maxPrice,
    })
  }
  if (state.inStock) {
    chips.push({ id: 'inStock', kind: 'inStock' })
  }
  for (const brand of state.brands) {
    chips.push({ id: `brand:${brand}`, kind: 'brand', value: brand })
  }
  for (const key of Object.keys(state.properties).sort()) {
    for (const value of state.properties[key] || []) {
      chips.push({ id: `pf:${key}:${value}`, kind: 'propertyValue', key, value })
    }
  }
  for (const key of Object.keys(state.propertyRanges).sort()) {
    const range = state.propertyRanges[key]
    if (range && (range.min !== undefined || range.max !== undefined)) {
      chips.push({
        id: `prange:${key}`,
        kind: 'propertyRange',
        key,
        min: range.min,
        max: range.max,
      })
    }
  }
  return chips
}

export type PaginationToken = number | 'ellipsis'

export function getPaginationRange(
  page: number,
  totalPages: number,
  siblings = 1,
): PaginationToken[] {
  if (totalPages <= 0) return []
  const current = Math.min(Math.max(1, page), totalPages)
  const totalSlots = siblings * 2 + 5

  if (totalPages <= totalSlots) {
    return Array.from({ length: totalPages }, (_, i) => i + 1)
  }

  const leftSibling = Math.max(current - siblings, 1)
  const rightSibling = Math.min(current + siblings, totalPages)
  const showLeftEllipsis = leftSibling > 2
  const showRightEllipsis = rightSibling < totalPages - 1

  const tokens: PaginationToken[] = [1]

  if (showLeftEllipsis) {
    tokens.push('ellipsis')
  } else {
    for (let p = 2; p < leftSibling; p++) tokens.push(p)
  }

  const rangeStart = Math.max(2, leftSibling)
  const rangeEnd = Math.min(totalPages - 1, rightSibling)
  for (let p = rangeStart; p <= rangeEnd; p++) tokens.push(p)

  if (showRightEllipsis) {
    tokens.push('ellipsis')
  } else {
    for (let p = rightSibling + 1; p < totalPages; p++) tokens.push(p)
  }

  tokens.push(totalPages)
  return tokens
}

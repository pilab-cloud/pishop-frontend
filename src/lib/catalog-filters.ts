import { client, type Category } from '@/lib/client'

export {
  buildCatalogUrl,
  catalogQueryToSearchInput,
  clearAllCatalogFilters,
  countActiveFilters,
  DEFAULT_PAGE_SIZE,
  getPaginationRange,
  listActiveFilterChips,
  PAGE_SIZE_OPTIONS,
  parseCatalogQuery,
  removeFilterChip,
  searchParamsToRecord,
  setRangeParam,
  toggleMultiValueParam,
  type ActiveFilterChip,
  type CatalogQueryState,
  type CatalogRef,
  type PaginationToken,
  type RawSearchParams,
} from '@/lib/catalog-query'

/**
 * Flat category list for the storefront filter panel.
 * Returns an empty list (instead of throwing) when the catalog API is down, so
 * product pages still render their results and an empty state.
 */
export async function getFilterCategories(): Promise<{ slug: string; name: string }[]> {
  try {
    const categories: Category[] = await client.getCategories({ page: 1, limit: 100 })
    return categories
      .filter((category) => category.isActive !== false)
      .map((category) => ({ slug: category.slug, name: category.name }))
  } catch (error) {
    console.error('Failed to load categories for filters:', error)
    return []
  }
}

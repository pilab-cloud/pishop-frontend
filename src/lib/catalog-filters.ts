import { unstable_cache } from 'next/cache'

import { client, type Category, type Product } from '@/lib/client'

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

const getCachedFilterCategories = unstable_cache(
  async (): Promise<{ slug: string; name: string }[]> => {
    const categories: Category[] = await client.getCategories({ page: 1, limit: 100 })
    return categories
      .filter((category) => category.isActive !== false)
      .map((category) => ({ slug: category.slug, name: category.name }))
  },
  ['filter-categories'],
  { revalidate: 300, tags: ['categories'] },
)

/**
 * Flat category list for the storefront filter panel.
 * Cached across requests (5m) and returns an empty list (instead of throwing)
 * when the catalog API is down, so product pages still render their results.
 */
export async function getFilterCategories(): Promise<{ slug: string; name: string }[]> {
  try {
    return await getCachedFilterCategories()
  } catch (error) {
    console.error('Failed to load categories for filters:', error)
    return []
  }
}

/**
 * Trims product records down to the minimal fields rendered by `<ProductGrid>`
 * (notably keeping only the primary image) to avoid serializing hundreds of
 * unused gallery URLs and long HTML descriptions into the RSC Flight payload.
 */
export function slimProductsForGrid(products: Product[]): Product[] {
  return products.map((product) => {
    const primaryImage = product.images?.[0]
    return {
      id: product.id,
      sku: product.sku,
      name: product.name,
      slug: product.slug,
      shortDescription: product.shortDescription,
      basePrice: product.basePrice,
      compareAtPrice: product.compareAtPrice,
      isActive: product.isActive,
      images: primaryImage
        ? [
            {
              id: primaryImage.id || primaryImage.url,
              url: primaryImage.url,
              altText: primaryImage.altText,
            },
          ]
        : [],
      tags: [],
      createdAt: '',
      updatedAt: '',
    }
  })
}

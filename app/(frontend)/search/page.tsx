import { Metadata } from 'next'
import Link from 'next/link'
import React, { Suspense } from 'react'

import { ActiveFilterChips } from '@/components/products/active-filter-chips'
import { BreadcrumbBar } from '@/components/products/breadcrumb-bar'
import { CatalogPagination } from '@/components/products/catalog-pagination'
import { TrackItemList } from '@/components/consent/TrackItemList'
import { TrackSearch } from '@/components/consent/TrackSearch'
import { MobileFilterDrawer } from '@/components/products/mobile-filter-drawer'
import { ProductFilters } from '@/components/products/product-filters'
import { ProductGrid } from '@/components/products/product-grid'
import { getT } from '@/i18n/server'
import {
  buildCatalogUrl,
  catalogQueryToSearchInput,
  countActiveFilters,
  getFilterCategories,
  parseCatalogQuery,
  slimProductsForGrid,
  type RawSearchParams,
} from '@/lib/catalog-filters'
import { client, ProductSortBy, SortOrder, type ProductSearchInput } from '@/lib/client'

import { SearchSortSelect } from './SearchSortSelect'

export const dynamic = 'force-dynamic'

type SearchPageProps = {
  searchParams: Promise<RawSearchParams>
}

export async function generateMetadata(props: SearchPageProps): Promise<Metadata> {
  const rawSearchParams = await props.searchParams
  const state = parseCatalogQuery(rawSearchParams)
  const query = state.q || ''
  const { t } = await getT('catalog')

  return {
    title: query ? t('search.headingFor', { query }) : t('search.heading'),
    description: t('search.description'),
  }
}

const SearchPageContent: React.FC<SearchPageProps> = async ({ searchParams }) => {
  const rawSearchParams = await searchParams
  const { t } = await getT('catalog')
  const state = parseCatalogQuery(rawSearchParams)
  const basePath = '/search'

  const baseInput = catalogQueryToSearchInput(state) as ProductSearchInput
  const input: ProductSearchInput = {
    query: state.q || '',
    ...baseInput,
    inStock: true,
    sortBy: baseInput.sortBy || ProductSortBy.RELEVANCE,
    sortOrder: baseInput.sortOrder || SortOrder.DESC,
  }

  const [searchResult, categories] = await Promise.all([
    client.searchProducts(input),
    getFilterCategories(),
  ])

  const { products, filters, total, totalPages } = searchResult
  const gridProducts = slimProductsForGrid(products)
  const activeFilterCount = countActiveFilters(state)
  const outOfRangePage = totalPages > 0 && state.page > totalPages

  const urlWithoutSort = buildCatalogUrl('', state, { sort: undefined, page: 1 })
  const paramsWithoutSort = urlWithoutSort.startsWith('?') ? urlWithoutSort.slice(1) : ''
  const start = total > 0 ? Math.min((state.page - 1) * state.limit + 1, total) : 0
  const end = total > 0 ? Math.min(state.page * state.limit, total) : 0

  return (
    <>
      <TrackSearch searchTerm={state.q} category={state.category} resultsCount={total} />
      <TrackItemList
        listId="search-results"
        listName={state.q ? `Search: ${state.q}` : 'Search Results'}
        products={gridProducts}
      />
      <BreadcrumbBar
        segments={[
          { name: t('search.title'), href: basePath },
          ...(state.q ? [{ name: state.q, href: `/search?q=${encodeURIComponent(state.q)}` }] : []),
        ]}
      />

      <div className="mx-auto max-w-[1280px] px-5 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold">
            {state.q ? t('search.headingFor', { query: state.q }) : t('search.heading')}
          </h1>
        </div>

        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          <aside className="hidden md:col-span-3 md:block">
            <ProductFilters basePath={basePath} categories={categories} facets={filters} />
          </aside>

          <div className="md:col-span-9">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-y border-border py-3">
              <div className="flex flex-wrap items-center gap-3">
                <MobileFilterDrawer
                  basePath={basePath}
                  categories={categories}
                  facets={filters}
                  showCategories
                  activeFilterCount={activeFilterCount}
                  total={total}
                />
                <div className="text-sm text-muted-foreground">
                  {state.q
                    ? t('search.foundFor', { count: total, query: state.q })
                    : t('search.found', { count: total })}
                  {total > 0 && (
                    <span className="ml-2 hidden sm:inline">
                      ({t('pagination.showingRange', { start, end, total })})
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-4">
                <SearchSortSelect
                  sort={state.sort || 'RELEVANCE'}
                  paramsWithoutSort={paramsWithoutSort}
                />
              </div>
            </div>

            <ActiveFilterChips
              basePath={basePath}
              state={state}
              facets={filters}
              categories={categories}
            />

            {gridProducts.length > 0 ? (
              <>
                <ProductGrid
                  products={gridProducts}
                  listId="search-results"
                  listName={state.q ? `Search: ${state.q}` : 'Search Results'}
                />
                <CatalogPagination basePath={basePath} state={state} totalPages={totalPages} />
              </>
            ) : outOfRangePage ? (
              <div className="py-16 text-center">
                <p className="text-lg text-muted-foreground">{t('pagination.outOfRange')}</p>
                <Link
                  href={buildCatalogUrl(basePath, state, { page: 1 })}
                  className="mt-4 inline-block font-semibold text-foreground underline underline-offset-4 hover:text-primary"
                >
                  {t('pagination.backToFirst')}
                </Link>
              </div>
            ) : (
              <div className="py-16 text-center">
                <p className="text-lg text-muted-foreground">
                  {t('search.empty')}
                  {state.q && <span> {t('search.tryDifferent')}</span>}
                </p>
                <Link
                  href={basePath}
                  className="mt-4 inline-block font-semibold text-foreground underline underline-offset-4 hover:text-primary"
                >
                  {t('filters.clear')}
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  )
}

export default function SearchPage(props: SearchPageProps) {
  return (
    <Suspense fallback={<div className="py-16 text-center">Loading...</div>}>
      <SearchPageContent {...props} />
    </Suspense>
  )
}

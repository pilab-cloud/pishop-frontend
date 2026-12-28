'use client'

import React from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useTranslation } from 'react-i18next'

import { MobileFilterDrawer } from '@/components/products/mobile-filter-drawer'
import type { FilterCategory } from '@/components/products/product-filters'
import { track } from '@/lib/analytics'
import {
  buildCatalogUrl,
  countActiveFilters,
  DEFAULT_PAGE_SIZE,
  PAGE_SIZE_OPTIONS,
  parseCatalogQuery,
  searchParamsToRecord,
} from '@/lib/catalog-filters'
import type { ProductFilters as ProductFacets } from '@/lib/client'

const SORT_KEYS = [
  { value: 'newest', key: 'newest' },
  { value: 'price_high_to_low', key: 'priceHigh' },
  { value: 'price_low_to_high', key: 'priceLow' },
  { value: 'best_selling', key: 'popular' },
]

type CollectionToolbarProps = {
  activeSort?: string
  total?: number
  page?: number
  limit?: number
  categories?: FilterCategory[]
  facets?: ProductFacets
  showCategories?: boolean
  basePath?: string
}

export const CollectionToolbar = ({
  activeSort,
  total,
  page = 1,
  limit = DEFAULT_PAGE_SIZE,
  categories,
  facets,
  showCategories = false,
  basePath,
}: CollectionToolbarProps) => {
  const { t } = useTranslation('catalog')
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const resolvedBasePath = basePath || pathname
  const state = parseCatalogQuery(searchParamsToRecord(searchParams))
  const activeFilterCount = countActiveFilters(state)

  const setSort = (value: string) => {
    track({
      name: 'sort_catalog',
      params: { sort_by: value, list_id: resolvedBasePath },
    })
    const url = buildCatalogUrl(resolvedBasePath, state, { sort: value, page: 1 })
    router.push(url, { scroll: false })
  }

  const setLimit = (nextLimit: number) => {
    const url = buildCatalogUrl(resolvedBasePath, state, { limit: nextLimit, page: 1 })
    router.push(url, { scroll: false })
  }

  const currentSort = activeSort || 'newest'
  const showRange = typeof total === 'number' && total > 0
  const start = showRange ? Math.min((page - 1) * limit + 1, total) : 0
  const end = showRange ? Math.min(page * limit, total) : 0

  return (
    <div className="mb-6 flex flex-col gap-3 border-y border-border py-3 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex flex-wrap items-center justify-between gap-3 lg:justify-start">
        {categories && (
          <MobileFilterDrawer
            basePath={resolvedBasePath}
            categories={categories}
            facets={facets}
            showCategories={showCategories}
            activeFilterCount={activeFilterCount}
            total={total ?? 0}
          />
        )}
        {showRange && (
          <span className="text-sm text-muted-foreground whitespace-nowrap">
            {t('pagination.showingRange', { start, end, total })}
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 lg:justify-end">
        <div className="flex items-center space-x-4 overflow-x-auto">
          <span className="whitespace-nowrap text-sm font-normal text-muted-foreground">
            {t('sort.label')}
          </span>
          <div className="flex space-x-4 whitespace-nowrap text-sm text-muted-foreground">
            {SORT_KEYS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setSort(opt.value)}
                aria-pressed={currentSort === opt.value}
                className={
                  currentSort === opt.value
                    ? 'font-semibold text-foreground transition-colors'
                    : 'transition-colors hover:text-primary'
                }
              >
                {t(`sort.${opt.key}`)}
              </button>
            ))}
          </div>
        </div>

        <label className="flex items-center gap-2 text-sm text-muted-foreground whitespace-nowrap">
          <span className="hidden sm:inline">{t('pagination.perPage')}</span>
          <select
            aria-label={t('pagination.itemsPerPage')}
            value={state.limit}
            onChange={(event) => setLimit(Number(event.target.value))}
            className="h-8 rounded-sm border border-border bg-background px-2 text-xs text-foreground"
          >
            {PAGE_SIZE_OPTIONS.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </label>
      </div>
    </div>
  )
}

'use client'

import { useState, useTransition } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { track } from '@/lib/analytics'
import {
  buildCatalogUrl,
  clearAllCatalogFilters,
  countActiveFilters,
  parseCatalogQuery,
  searchParamsToRecord,
  setRangeParam,
  toggleMultiValueParam,
  type CatalogQueryState,
} from '@/lib/catalog-filters'
import type { ProductFilters as ProductFacets, PropertyFacet } from '@/lib/client'
import { translateSpecLabel, translateSpecValue } from '@/lib/spec-i18n'
import { cn } from '@/lib/utils'

export type FilterCategory = {
  slug: string
  name: string
}

type ProductFiltersProps = {
  /** Categories offered in the panel (flattened tree). */
  categories: FilterCategory[]
  /** Dynamic facets returned by `searchProducts`. */
  facets?: ProductFacets
  /** Path the filters apply to, e.g. `/search` or `/collections/laptops`. */
  basePath: string
  /** Hide the category picker when the page is already scoped to a category. */
  showCategories?: boolean
  /** Optional callback triggered after a filter navigation (e.g. close mobile drawer). */
  onNavigate?: () => void
  /** Optional prefix to avoid duplicate DOM IDs when rendered in both sidebar and mobile drawer. */
  idPrefix?: string
}

const DEFAULT_EXPANDED_PROPS = 5
const DEFAULT_VISIBLE_OPTIONS = 6

function parseOptionalNumber(raw: FormDataEntryValue | null): number | undefined {
  const str = String(raw ?? '').trim()
  if (!str) return undefined
  const num = Number(str)
  return Number.isFinite(num) ? num : undefined
}

export function ProductFilters({
  categories,
  facets,
  basePath,
  showCategories = true,
  onNavigate,
  idPrefix = 'desktop',
}: ProductFiltersProps) {
  const { t } = useTranslation('catalog')
  const router = useRouter()
  const searchParams = useSearchParams()
  const [isPending, startTransition] = useTransition()

  const state = parseCatalogQuery(searchParamsToRecord(searchParams))
  const activeFilterCount = countActiveFilters(state)
  const propertyFacets = facets?.properties ?? []
  const brands = facets?.brands ?? []
  const showBrands = brands.length >= 2 || state.brands.length > 0

  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({})
  const [expandedOptions, setExpandedOptions] = useState<Record<string, boolean>>({})

  const navigate = (
    nextState: CatalogQueryState,
    filterMeta?: { filterType: string; filterValue: string },
  ) => {
    if (filterMeta) {
      track({
        name: 'filter_catalog',
        params: {
          filter_type: filterMeta.filterType,
          filter_value: filterMeta.filterValue,
          list_id: basePath,
        },
      })
    }
    const url = buildCatalogUrl(basePath, nextState)
    startTransition(() => {
      router.push(url, { scroll: false })
    })
    onNavigate?.()
  }

  const isPropertyExpanded = (facet: PropertyFacet, index: number): boolean => {
    if (facet.key in collapsedSections) {
      return !collapsedSections[facet.key]
    }
    const isActive =
      Boolean(state.properties[facet.key]?.length) || Boolean(state.propertyRanges[facet.key])
    return index < DEFAULT_EXPANDED_PROPS || isActive
  }

  const toggleSection = (key: string, currentlyExpanded: boolean) => {
    setCollapsedSections((prev) => ({ ...prev, [key]: currentlyExpanded }))
  }

  const handlePriceSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const minPrice = parseOptionalNumber(formData.get('minPrice'))
    const maxPrice = parseOptionalNumber(formData.get('maxPrice'))
    navigate(
      { ...state, minPrice, maxPrice, page: 1 },
      { filterType: 'price', filterValue: `${minPrice ?? ''}-${maxPrice ?? ''}` },
    )
  }

  const handleRangeSubmit = (propKey: string, event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const min = parseOptionalNumber(formData.get('min'))
    const max = parseOptionalNumber(formData.get('max'))
    navigate(setRangeParam(state, propKey, min, max), {
      filterType: `spec:${propKey}`,
      filterValue: `${min ?? ''}-${max ?? ''}`,
    })
  }

  const priceMinPlaceholder =
    facets?.priceRange && facets.priceRange.max > 0
      ? String(Math.floor(facets.priceRange.min))
      : t('filters.min')
  const priceMaxPlaceholder =
    facets?.priceRange && facets.priceRange.max > 0
      ? String(Math.ceil(facets.priceRange.max))
      : t('filters.max')

  return (
    <div
      className={cn(
        'w-full space-y-6 pr-0 md:pr-4',
        isPending && 'opacity-65 transition-opacity',
      )}
      aria-busy={isPending}
    >
      {showCategories && (
        <section>
          <h3 className="mb-3 border-b border-border pb-2 font-heading text-sm font-bold uppercase tracking-wide">
            {t('filters.categories')}
          </h3>
          {categories.length === 0 ? (
            <p className="text-sm text-muted-foreground">—</p>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center space-x-2.5">
                <input
                  type="radio"
                  id={`${idPrefix}-category-all`}
                  name={`${idPrefix}-category`}
                  checked={!state.category}
                  onChange={() =>
                    navigate(
                      { ...state, category: undefined, page: 1 },
                      { filterType: 'category', filterValue: 'all' },
                    )
                  }
                  className="accent-primary"
                />
                <Label htmlFor={`${idPrefix}-category-all`} className="cursor-pointer font-normal">
                  {t('filters.allCategories')}
                </Label>
              </div>
              {categories.map((item) => (
                <div key={item.slug} className="flex items-center space-x-2.5">
                  <input
                    type="radio"
                    id={`${idPrefix}-category-${item.slug}`}
                    name={`${idPrefix}-category`}
                    checked={state.category === item.slug}
                    onChange={() =>
                      navigate(
                        { ...state, category: item.slug, page: 1 },
                        { filterType: 'category', filterValue: item.slug },
                      )
                    }
                    className="accent-primary"
                  />
                  <Label
                    htmlFor={`${idPrefix}-category-${item.slug}`}
                    className="cursor-pointer font-normal"
                  >
                    {item.name}
                  </Label>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <section>
        <h3 className="mb-3 border-b border-border pb-2 font-heading text-sm font-bold uppercase tracking-wide">
          {t('filters.priceRange')}
        </h3>
        <form
          key={`price-${state.minPrice ?? ''}-${state.maxPrice ?? ''}`}
          onSubmit={handlePriceSubmit}
          className="space-y-2.5"
        >
          <div className="flex items-center gap-2">
            <Input
              type="number"
              inputMode="numeric"
              min={0}
              name="minPrice"
              placeholder={priceMinPlaceholder}
              aria-label={t('filters.minPrice')}
              defaultValue={state.minPrice !== undefined ? String(state.minPrice) : ''}
              className="h-9"
            />
            <span className="text-muted-foreground">–</span>
            <Input
              type="number"
              inputMode="numeric"
              min={0}
              name="maxPrice"
              placeholder={priceMaxPlaceholder}
              aria-label={t('filters.maxPrice')}
              defaultValue={state.maxPrice !== undefined ? String(state.maxPrice) : ''}
              className="h-9"
            />
          </div>
          <Button type="submit" size="sm" variant="outline" className="w-full" disabled={isPending}>
            {t('filters.apply')}
          </Button>
        </form>
      </section>

      <section>
        <h3 className="mb-3 border-b border-border pb-2 font-heading text-sm font-bold uppercase tracking-wide">
          {t('filters.availability')}
        </h3>
        <div className="flex items-center gap-2.5">
          <Checkbox
            id={`${idPrefix}-in-stock`}
            checked={state.inStock}
            onCheckedChange={(checked) =>
              navigate(
                { ...state, inStock: checked === true, page: 1 },
                { filterType: 'in_stock', filterValue: String(checked === true) },
              )
            }
          />
          <Label htmlFor={`${idPrefix}-in-stock`} className="cursor-pointer font-normal">
            {t('filters.inStockOnly')}
          </Label>
        </div>
      </section>

      {showBrands && (
        <section>
          <h3 className="mb-3 border-b border-border pb-2 font-heading text-sm font-bold uppercase tracking-wide">
            {t('filters.brand')}
          </h3>
          <div className="space-y-2">
            {brands.map((brand) => {
              const checked = state.brands.includes(brand.name)
              const checkboxId = `${idPrefix}-brand-${brand.name}`
              return (
                <div key={brand.name} className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Checkbox
                      id={checkboxId}
                      checked={checked}
                      onCheckedChange={() =>
                        navigate(toggleMultiValueParam(state, 'brand', brand.name), {
                          filterType: 'brand',
                          filterValue: brand.name,
                        })
                      }
                    />
                    <Label
                      htmlFor={checkboxId}
                      className="cursor-pointer truncate font-normal leading-snug"
                    >
                      {brand.name}
                    </Label>
                  </div>
                  <span className="shrink-0 text-xs text-muted-foreground">({brand.count})</span>
                </div>
              )
            })}
          </div>
        </section>
      )}

      {propertyFacets.map((facet, index) => {
        const expanded = isPropertyExpanded(facet, index)
        const label = translateSpecLabel(facet.key, facet.label, t)
        const activeValues = state.properties[facet.key] || []
        const activeRange = state.propertyRanges[facet.key]
        const unitLabel = facet.unit
          ? facet.unit === 'year'
            ? t('product.unitYear')
            : facet.unit
          : null

        const showAll = Boolean(expandedOptions[facet.key])
        const hasSingleTrueBoolean =
          facet.filterType === 'BOOLEAN' &&
          facet.values.length === 1 &&
          facet.values[0].value === 'true' &&
          !activeValues.includes('false')

        const visibleEnumValues = (() => {
          if (showAll || facet.values.length <= DEFAULT_VISIBLE_OPTIONS) {
            return facet.values
          }
          const initial = facet.values.slice(0, DEFAULT_VISIBLE_OPTIONS)
          const initialSet = new Set(initial.map((v) => v.value))
          const activeExtras = facet.values.filter(
            (v) => activeValues.includes(v.value) && !initialSet.has(v.value),
          )
          return [...initial, ...activeExtras]
        })()
        const hiddenCount = facet.values.length - visibleEnumValues.length

        return (
          <section key={facet.key}>
            <button
              type="button"
              onClick={() => toggleSection(facet.key, expanded)}
              aria-expanded={expanded}
              className="mb-3 flex w-full items-center justify-between border-b border-border pb-2 text-left font-heading text-sm font-bold uppercase tracking-wide text-foreground hover:text-primary"
            >
              <span>
                {label}
                {unitLabel && (
                  <span className="ml-1 text-xs font-normal normal-case text-muted-foreground">
                    ({unitLabel})
                  </span>
                )}
              </span>
              {expanded ? (
                <ChevronUp className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              ) : (
                <ChevronDown
                  className="size-4 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
              )}
            </button>

            {expanded && (
              <div>
                {facet.filterType === 'RANGE' ? (
                  <form
                    key={`range-${facet.key}-${activeRange?.min ?? ''}-${activeRange?.max ?? ''}`}
                    onSubmit={(event) => handleRangeSubmit(facet.key, event)}
                    className="space-y-2.5"
                  >
                    <div className="flex items-center gap-2">
                      <Input
                        type="number"
                        inputMode="decimal"
                        name="min"
                        placeholder={
                          facet.min !== null && facet.min !== undefined
                            ? String(facet.min)
                            : t('filters.from')
                        }
                        aria-label={`${label} ${t('filters.min')}`}
                        defaultValue={activeRange?.min !== undefined ? String(activeRange.min) : ''}
                        className="h-9"
                      />
                      <span className="text-muted-foreground">–</span>
                      <Input
                        type="number"
                        inputMode="decimal"
                        name="max"
                        placeholder={
                          facet.max !== null && facet.max !== undefined
                            ? String(facet.max)
                            : t('filters.to')
                        }
                        aria-label={`${label} ${t('filters.max')}`}
                        defaultValue={activeRange?.max !== undefined ? String(activeRange.max) : ''}
                        className="h-9"
                      />
                    </div>
                    <Button
                      type="submit"
                      size="sm"
                      variant="outline"
                      className="w-full"
                      disabled={isPending}
                    >
                      {t('filters.apply')}
                    </Button>
                  </form>
                ) : hasSingleTrueBoolean ? (
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Checkbox
                        id={`${idPrefix}-pf-${facet.key}-true`}
                        checked={activeValues.includes('true')}
                        onCheckedChange={() =>
                          navigate(toggleMultiValueParam(state, `pf_${facet.key}`, 'true'), {
                            filterType: `spec:${facet.key}`,
                            filterValue: 'true',
                          })
                        }
                      />
                      <Label
                        htmlFor={`${idPrefix}-pf-${facet.key}-true`}
                        className="cursor-pointer font-normal leading-snug"
                      >
                        {label}
                      </Label>
                    </div>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      ({facet.values[0].count})
                    </span>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {visibleEnumValues.map((opt) => {
                      const checked = activeValues.includes(opt.value)
                      const checkboxId = `${idPrefix}-pf-${facet.key}-${opt.value}`
                      const optionLabel = translateSpecValue(
                        facet.key,
                        opt.value,
                        null,
                        t,
                        opt.label,
                      )
                      return (
                        <div key={opt.value} className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2.5">
                            <Checkbox
                              id={checkboxId}
                              checked={checked}
                              onCheckedChange={() =>
                                navigate(
                                  toggleMultiValueParam(state, `pf_${facet.key}`, opt.value),
                                  {
                                    filterType: `spec:${facet.key}`,
                                    filterValue: opt.value,
                                  },
                                )
                              }
                            />
                            <Label
                              htmlFor={checkboxId}
                              className="cursor-pointer break-words font-normal leading-snug"
                            >
                              {optionLabel}
                            </Label>
                          </div>
                          <span className="shrink-0 text-xs text-muted-foreground">
                            ({opt.count})
                          </span>
                        </div>
                      )
                    })}

                    {facet.values.length > DEFAULT_VISIBLE_OPTIONS && (
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedOptions((prev) => ({
                            ...prev,
                            [facet.key]: !prev[facet.key],
                          }))
                        }
                        className="mt-1 text-xs font-semibold text-foreground underline underline-offset-4 hover:text-primary"
                      >
                        {showAll
                          ? t('filters.showLess')
                          : t('filters.showMore', { count: hiddenCount })}
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </section>
        )
      })}

      {activeFilterCount > 0 && (
        <Button
          type="button"
          variant="outline"
          className="w-full"
          disabled={isPending}
          onClick={() =>
            navigate(clearAllCatalogFilters(state), {
              filterType: 'clear_all',
              filterValue: 'all',
            })
          }
        >
          {t('filters.clear')}
        </Button>
      )}
    </div>
  )
}

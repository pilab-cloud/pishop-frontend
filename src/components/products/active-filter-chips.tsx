'use client'

import { X } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useTransition } from 'react'
import { useTranslation } from 'react-i18next'

import {
  buildCatalogUrl,
  clearAllCatalogFilters,
  listActiveFilterChips,
  removeFilterChip,
  type ActiveFilterChip,
  type CatalogQueryState,
} from '@/lib/catalog-filters'
import type { FilterCategory } from '@/components/products/product-filters'
import type { ProductFilters } from '@/lib/client'
import { translateSpecLabel, translateSpecValue } from '@/lib/spec-i18n'
import { cn } from '@/lib/utils'

type ActiveFilterChipsProps = {
  basePath: string
  state: CatalogQueryState
  facets?: ProductFilters
  categories?: FilterCategory[]
}

export function ActiveFilterChips({
  basePath,
  state,
  facets,
  categories = [],
}: ActiveFilterChipsProps) {
  const { t } = useTranslation('catalog')
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  const chips = listActiveFilterChips(state)
  if (chips.length === 0) return null

  const facetByKey = new Map((facets?.properties || []).map((f) => [f.key, f]))
  const categoryNameBySlug = new Map(categories.map((c) => [c.slug, c.name]))

  const navigate = (nextState: CatalogQueryState) => {
    const url = buildCatalogUrl(basePath, nextState)
    startTransition(() => {
      router.push(url, { scroll: false })
    })
  }

  const formatChipLabel = (chip: ActiveFilterChip): string => {
    switch (chip.kind) {
      case 'category':
        return `${t('filters.categories')}: ${categoryNameBySlug.get(chip.value) || chip.value}`
      case 'brand':
        return `${t('filters.brand')}: ${chip.value}`
      case 'inStock':
        return t('filters.inStockOnly')
      case 'priceRange': {
        const min = chip.min !== undefined ? String(chip.min) : ''
        const max = chip.max !== undefined ? String(chip.max) : ''
        if (min && max) return `${t('filters.priceRange')}: ${min}–${max}`
        if (min) return `${t('filters.priceRange')}: ≥ ${min}`
        return `${t('filters.priceRange')}: ≤ ${max}`
      }
      case 'propertyValue': {
        const facet = facetByKey.get(chip.key)
        const label = translateSpecLabel(chip.key, facet?.label, t)
        const valueMeta = facet?.values.find((v) => v.value === chip.value)
        const valDisplay = translateSpecValue(
          chip.key,
          chip.value,
          facet?.unit,
          t,
          valueMeta?.label,
        )
        return `${label}: ${valDisplay}`
      }
      case 'propertyRange': {
        const facet = facetByKey.get(chip.key)
        const label = translateSpecLabel(chip.key, facet?.label, t)
        const unitSuffix = facet?.unit
          ? ` ${facet.unit === 'year' ? t('product.unitYear') : facet.unit}`
          : ''
        const min = chip.min !== undefined ? String(chip.min) : ''
        const max = chip.max !== undefined ? String(chip.max) : ''
        if (min && max) return `${label}: ${min}–${max}${unitSuffix}`
        if (min) return `${label}: ≥ ${min}${unitSuffix}`
        return `${label}: ≤ ${max}${unitSuffix}`
      }
    }
  }

  return (
    <div
      aria-label={t('filters.activeFilters')}
      className={cn(
        'mb-5 flex flex-wrap items-center gap-2',
        isPending && 'opacity-60 transition-opacity',
      )}
    >
      {chips.map((chip) => {
        const label = formatChipLabel(chip)
        return (
          <button
            key={chip.id}
            type="button"
            disabled={isPending}
            onClick={() => navigate(removeFilterChip(state, chip))}
            aria-label={t('filters.removeFilter', { label })}
            className="inline-flex items-center gap-1.5 rounded-sm border border-border bg-muted px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:border-foreground hover:bg-background"
          >
            <span>{label}</span>
            <X className="size-3.5 text-muted-foreground" aria-hidden="true" />
          </button>
        )
      })}
      <button
        type="button"
        disabled={isPending}
        onClick={() => navigate(clearAllCatalogFilters(state))}
        className="ml-1 text-xs font-semibold text-foreground underline underline-offset-4 hover:text-primary"
      >
        {t('filters.clearAll')}
      </button>
    </div>
  )
}

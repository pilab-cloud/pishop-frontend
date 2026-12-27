'use client'

import { useEffect, useState } from 'react'
import { SlidersHorizontal, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { ProductFilters, type FilterCategory } from '@/components/products/product-filters'
import { Button } from '@/components/ui/button'
import type { ProductFilters as ProductFacets } from '@/lib/client'

type MobileFilterDrawerProps = {
  basePath: string
  categories: FilterCategory[]
  facets?: ProductFacets
  showCategories?: boolean
  activeFilterCount: number
  total: number
}

export function MobileFilterDrawer({
  basePath,
  categories,
  facets,
  showCategories = true,
  activeFilterCount,
  total,
}: MobileFilterDrawerProps) {
  const { t } = useTranslation('catalog')
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const triggerLabel =
    activeFilterCount > 0
      ? t('filters.filtersButtonCount', { count: activeFilterCount })
      : t('filters.filtersButton')

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setOpen(true)}
        className="gap-2 md:hidden"
        aria-expanded={open}
      >
        <SlidersHorizontal className="size-4" aria-hidden="true" />
        <span>{triggerLabel}</span>
      </Button>

      {open && (
        <>
          <div
            className="fixed inset-0 z-40 bg-foreground/50 md:hidden"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />

          <div
            role="dialog"
            aria-modal="true"
            aria-label={t('filters.title')}
            className="fixed inset-y-0 left-0 z-50 flex w-full max-w-sm flex-col border-r border-border bg-background text-foreground md:hidden"
          >
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <h2 className="font-heading text-base font-bold uppercase tracking-wide">
                {t('filters.title')}
              </h2>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setOpen(false)}
                aria-label={t('filters.closeFilters')}
              >
                <X className="size-4" aria-hidden="true" />
              </Button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-5">
              <ProductFilters
                basePath={basePath}
                categories={categories}
                facets={facets}
                showCategories={showCategories}
                idPrefix="mobile"
                onNavigate={() => setOpen(false)}
              />
            </div>

            <div className="border-t border-border bg-background p-4">
              <Button type="button" className="w-full" onClick={() => setOpen(false)}>
                {t('filters.showResults', { count: total })}
              </Button>
            </div>
          </div>
        </>
      )}
    </>
  )
}

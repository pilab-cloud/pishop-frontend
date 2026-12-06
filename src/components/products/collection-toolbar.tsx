'use client'

import React from 'react'
import { useTranslation } from 'react-i18next'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'

const SORT_KEYS = [
  { value: 'newest', key: 'newest' },
  { value: 'price_high_to_low', key: 'priceHigh' },
  { value: 'price_low_to_high', key: 'priceLow' },
  { value: 'best_selling', key: 'popular' },
]

export const CollectionToolbar = ({ activeSort }: { activeSort?: string }) => {
  const { t } = useTranslation('catalog')
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const setSort = (value: string) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set('sort', value)
    router.push(`${pathname}?${params.toString()}`)
  }

  const currentSort = activeSort || 'newest'

  return (
    <div className="flex flex-col lg:flex-row justify-between items-center mb-8 py-3 border-y border-border">
      <div className="flex items-center space-x-4 mb-4 lg:mb-0 w-full lg:w-auto overflow-x-auto">
        <span className="text-muted-foreground text-sm font-normal whitespace-nowrap">
          {t('sort.label')}
        </span>
        <div className="flex space-x-6 text-sm text-muted-foreground whitespace-nowrap">
          {SORT_KEYS.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setSort(opt.value)}
              className={
                currentSort === opt.value
                  ? 'text-foreground font-semibold transition-colors'
                  : 'hover:text-primary transition-colors'
              }
            >
              {t(`sort.${opt.key}`)}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

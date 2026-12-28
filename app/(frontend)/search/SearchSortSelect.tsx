'use client'

import { useRouter } from 'next/navigation'
import { useTranslation } from 'react-i18next'
import { track } from '@/lib/analytics'

const SORT_OPTIONS = [
  { value: 'RELEVANCE', key: 'relevance' },
  { value: 'PRICE_LOW_TO_HIGH', key: 'priceLow' },
  { value: 'PRICE_HIGH_TO_LOW', key: 'priceHigh' },
  { value: 'NEWEST', key: 'newest' },
]

export const SearchSortSelect = ({
  sort,
  paramsWithoutSort,
}: {
  sort: string
  paramsWithoutSort: string
}) => {
  const { t } = useTranslation('catalog')
  const router = useRouter()

  return (
    <select
      defaultValue={sort}
      onChange={(e) => {
        track({
          name: 'sort_catalog',
          params: { sort_by: e.target.value, list_id: '/search' },
        })
        const params = new URLSearchParams(paramsWithoutSort)
        params.set('sort', e.target.value)
        router.push(`/search?${params.toString()}`)
      }}
      className="rounded-sm border border-border px-3 py-2 text-sm"
    >
      {SORT_OPTIONS.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {t(`sort.${opt.key}`)}
        </option>
      ))}
    </select>
  )
}

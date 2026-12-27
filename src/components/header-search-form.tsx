'use client'

import { SearchBox } from '@pishop/headless/search-box'
import { Search } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

export const HeaderSearchForm = ({
  categories,
  inputClassName,
  selectClassName,
  buttonClassName,
  onSubmitted,
}: {
  categories: { slug?: string | null; name: string }[]
  inputClassName: string
  selectClassName: string
  buttonClassName: string
  onSubmitted?: () => void
}) => {
  const { t } = useTranslation('catalog')
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('all')

  const handleSearch = (q: string) => {
    const params = new URLSearchParams()
    if (q) params.set('q', q)
    if (category !== 'all') params.set('category', category)
    router.push(`/search?${params.toString()}`)
    onSubmitted?.()
  }

  return (
    <SearchBox.Root
      value={query}
      onValueChange={setQuery}
      onSearch={handleSearch}
      className="flex h-full w-full min-w-0 flex-1 flex-row items-center"
    >
      <select
        aria-label={t('search.all')}
        className={selectClassName}
        value={category}
        onChange={(e) => setCategory(e.target.value)}
      >
        <option value="all">{t('search.all')}</option>
        {categories.map((c) => (
          <option key={c.slug} value={c.slug || ''}>
            {c.name}
          </option>
        ))}
      </select>
      <SearchBox.Input className={inputClassName} placeholder={t('search.placeholder')} />
      <SearchBox.Submit aria-label={t('search.title')} className={buttonClassName}>
        <Search className="size-4" aria-hidden="true" />
      </SearchBox.Submit>
    </SearchBox.Root>
  )
}

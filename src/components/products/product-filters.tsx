'use client'

import { useSearchParams } from 'next/navigation'
import { useRouter } from 'next/navigation'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export type FilterCategory = {
  slug: string
  name: string
}

type ProductFiltersProps = {
  /** Categories offered in the panel (flattened tree). */
  categories: FilterCategory[]
  /** Path the filters apply to, e.g. `/search` or `/collections/laptops`. */
  basePath: string
  /** Hide the category picker when the page is already scoped to a category. */
  showCategories?: boolean
}

/**
 * Storefront filter panel. Inputs are uncontrolled and the form is keyed by the
 * current query string, so navigating to a new URL resets it to the URL values
 * without effects.
 */
export function ProductFilters({
  categories,
  basePath,
  showCategories = true,
}: ProductFiltersProps) {
  const { t } = useTranslation('catalog')
  const router = useRouter()
  const searchParams = useSearchParams()

  const currentCategory = searchParams.get('category') || ''
  const hasActiveFilters = Boolean(
    searchParams.get('category') ||
      searchParams.get('minPrice') ||
      searchParams.get('maxPrice') ||
      searchParams.get('inStock'),
  )

  const applyFilters = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const params = new URLSearchParams(searchParams.toString())

    const category = String(formData.get('category') || '').trim()
    const minPrice = String(formData.get('minPrice') || '').trim()
    const maxPrice = String(formData.get('maxPrice') || '').trim()
    const inStock = formData.get('inStock') === 'true'

    if (category) params.set('category', category)
    else params.delete('category')

    if (minPrice) params.set('minPrice', minPrice)
    else params.delete('minPrice')

    if (maxPrice) params.set('maxPrice', maxPrice)
    else params.delete('maxPrice')

    if (inStock) params.set('inStock', 'true')
    else params.delete('inStock')

    params.delete('page')

    const query = params.toString()
    router.push(query ? `${basePath}?${query}` : basePath)
  }

  const resetFilters = () => {
    const params = new URLSearchParams(searchParams.toString())
    ;['category', 'minPrice', 'maxPrice', 'inStock', 'page'].forEach((key) => params.delete(key))
    const query = params.toString()
    router.push(query ? `${basePath}?${query}` : basePath)
  }

  return (
    <form
      key={searchParams.toString()}
      onSubmit={applyFilters}
      className="w-full space-y-8 pr-0 md:pr-4"
    >
      {showCategories && (
        <div>
          <h3 className="mb-4 border-b border-border pb-2 text-lg font-bold uppercase">
            {t('filters.categories')}
          </h3>
          {categories.length === 0 ? (
            <p className="text-sm text-muted-foreground">No categories available.</p>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center space-x-3">
                <input
                  type="radio"
                  id="filter-category-all"
                  name="category"
                  value=""
                  defaultChecked={!currentCategory}
                  className="accent-primary"
                />
                <Label htmlFor="filter-category-all">{t('filters.allCategories')}</Label>
              </div>
              {categories.map((item) => (
                <div key={item.slug} className="flex items-center space-x-3">
                  <input
                    type="radio"
                    id={`filter-category-${item.slug}`}
                    name="category"
                    value={item.slug}
                    defaultChecked={currentCategory === item.slug}
                    className="accent-primary"
                  />
                  <Label htmlFor={`filter-category-${item.slug}`}>{item.name}</Label>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div>
        <h3 className="mb-4 border-b border-border pb-2 text-lg font-bold uppercase">
          {t('filters.priceRange')}
        </h3>
        <div className="flex items-center gap-2">
          <Input
            type="number"
            inputMode="numeric"
            min={0}
            name="minPrice"
            placeholder={t('filters.min')}
            aria-label={t('filters.minPrice')}
            defaultValue={searchParams.get('minPrice') || ''}
          />
          <span className="text-muted-foreground">–</span>
          <Input
            type="number"
            inputMode="numeric"
            min={0}
            name="maxPrice"
            placeholder={t('filters.max')}
            aria-label={t('filters.maxPrice')}
            defaultValue={searchParams.get('maxPrice') || ''}
          />
        </div>
      </div>

      <div>
        <h3 className="mb-4 border-b border-border pb-2 text-lg font-bold uppercase">
          {t('filters.availability')}
        </h3>
        <div className="flex items-center space-x-3">
          <input
            type="checkbox"
            id="filter-in-stock"
            name="inStock"
            value="true"
            defaultChecked={searchParams.get('inStock') === 'true'}
            className="h-4 w-4 accent-primary"
          />
          <Label htmlFor="filter-in-stock">{t('filters.inStockOnly')}</Label>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Button type="submit">{t('filters.apply')}</Button>
        {hasActiveFilters && (
          <Button type="button" variant="outline" onClick={resetFilters}>
            {t('filters.clear')}
          </Button>
        )}
      </div>
    </form>
  )
}

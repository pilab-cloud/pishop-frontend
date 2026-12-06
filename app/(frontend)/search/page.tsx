import { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { client, Product, ProductSearchInput, ProductSortBy, SortOrder } from '@/lib/client'
import { ProductGrid } from '@/components/products/product-grid'
import { ProductFilters } from '@/components/products/product-filters'
import { BreadcrumbBar } from '@/components/products/breadcrumb-bar'
import { getFilterCategories } from '@/lib/catalog-filters'
import { SearchSortSelect } from './SearchSortSelect'
import { getT } from '@/i18n/server'

export const dynamic = 'force-dynamic'

interface SearchParams {
  q?: string
  category?: string
  collection?: string
  minPrice?: string
  maxPrice?: string
  inStock?: string
  tags?: string
  sort?: string
  page?: string
}

type SearchPageProps = {
  searchParams: Promise<SearchParams>
}

async function getSearchResults(
  searchParams: SearchParams,
): Promise<{ products: Product[]; total: number; page: number; totalPages: number }> {
  const page = parseInt(searchParams.page || '1', 10)
  const limit = 12

  const input: ProductSearchInput = {
    query: searchParams.q || '',
    pagination: { page, limit },
    sortBy: (searchParams.sort as ProductSortBy) || ProductSortBy.RELEVANCE,
    sortOrder: SortOrder.DESC,
  }

  if (searchParams.category) {
    input.category = searchParams.category
  }
  if (searchParams.collection) {
    input.collection = searchParams.collection
  }
  if (searchParams.minPrice) {
    input.priceMin = parseFloat(searchParams.minPrice)
  }
  if (searchParams.maxPrice) {
    input.priceMax = parseFloat(searchParams.maxPrice)
  }
  if (searchParams.inStock === 'true') {
    input.inStock = true
  }

  try {
    const { products, total, totalPages } = await client.searchProducts(input)
    return { products, total, page, totalPages }
  } catch (error) {
    console.error('Search error:', error)
    return {
      products: [],
      total: 0,
      page: 1,
      totalPages: 0,
    }
  }
}

export async function generateMetadata(props: SearchPageProps): Promise<Metadata> {
  const searchParams = await props.searchParams
  const query = searchParams.q || ''
  const { t } = await getT('catalog')

  return {
    title: query ? t('search.headingFor', { query }) : t('search.heading'),
    description: t('search.description'),
  }
}

const SearchFilters = async ({
  searchParams,
  total,
}: {
  searchParams: SearchParams
  total: number
}) => {
  const { t } = await getT('catalog')
  const currentParams = new URLSearchParams()

  if (searchParams.q) currentParams.set('q', searchParams.q)
  if (searchParams.category) currentParams.set('category', searchParams.category)
  if (searchParams.minPrice) currentParams.set('minPrice', searchParams.minPrice)
  if (searchParams.maxPrice) currentParams.set('maxPrice', searchParams.maxPrice)
  if (searchParams.inStock === 'true') currentParams.set('inStock', 'true')

  const sort = searchParams.sort || 'RELEVANCE'

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border py-4">
      <div className="text-sm text-muted-foreground">
        {searchParams.q
          ? t('search.foundFor', { count: total, query: searchParams.q })
          : t('search.found', { count: total })}
      </div>

      <div className="flex items-center gap-4">
        <SearchSortSelect sort={sort} paramsWithoutSort={currentParams.toString()} />
      </div>
    </div>
  )
}

const PaginationControls = async ({
  searchParams,
  totalPages,
}: {
  searchParams: SearchParams
  totalPages: number
}) => {
  const { t } = await getT('catalog')
  const page = parseInt(searchParams.page || '1', 10)

  if (totalPages <= 1) return null

  const buildUrl = (newPage: number) => {
    const params = new URLSearchParams()
    if (searchParams.q) params.set('q', searchParams.q)
    if (searchParams.category) params.set('category', searchParams.category)
    if (searchParams.minPrice) params.set('minPrice', searchParams.minPrice)
    if (searchParams.maxPrice) params.set('maxPrice', searchParams.maxPrice)
    if (searchParams.inStock === 'true') params.set('inStock', 'true')
    if (searchParams.sort && searchParams.sort !== 'RELEVANCE')
      params.set('sort', searchParams.sort)
    params.set('page', String(newPage))
    return `/search?${params.toString()}`
  }

  return (
    <div className="flex items-center justify-center gap-2 py-8">
      {page > 1 && (
        <a
          href={buildUrl(page - 1)}
          className="rounded-sm border border-border px-4 py-2 text-sm hover:bg-muted"
        >
          {t('search.previous')}
        </a>
      )}

      <span className="px-4 text-sm">{t('search.page', { page, total: totalPages })}</span>

      {page < totalPages && (
        <a
          href={buildUrl(page + 1)}
          className="rounded-sm border border-border px-4 py-2 text-sm hover:bg-muted"
        >
          {t('search.next')}
        </a>
      )}
    </div>
  )
}

const SearchPageContent: React.FC<SearchPageProps> = async ({ searchParams }) => {
  const params = await searchParams
  const { t } = await getT('catalog')

  const [{ products, total, page, totalPages }, categories] = await Promise.all([
    getSearchResults(params),
    getFilterCategories(),
  ])

  return (
    <>
      <BreadcrumbBar
        segments={[
          { name: t('search.title'), href: '/search' },
          ...(params.q ? [{ name: params.q, href: `/search?q=${params.q}` }] : []),
        ]}
      />

      <div className="mx-auto max-w-[1280px] px-5 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold">
            {params.q ? t('search.headingFor', { query: params.q }) : t('search.heading')}
          </h1>
        </div>

        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          <div className="md:col-span-3">
            <ProductFilters basePath="/search" categories={categories} />
          </div>

          <div className="md:col-span-9">
            <SearchFilters searchParams={params} total={total} />

            {products.length > 0 ? (
              <>
                <ProductGrid products={products} />
                <PaginationControls searchParams={params} totalPages={totalPages} />
              </>
            ) : (
              <div className="py-16 text-center">
                <p className="text-lg text-muted-foreground">
                  {t('search.empty')}
                  {params.q && <span> {t('search.tryDifferent')}</span>}
                </p>
                <Link href="/search" className="mt-4 inline-block text-primary hover:underline">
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

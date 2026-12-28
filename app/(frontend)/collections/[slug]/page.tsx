import { Metadata } from 'next'
import { unstable_cache } from 'next/cache'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import React, { cache, Suspense } from 'react'
import { ErrorBoundary } from 'next/dist/client/components/error-boundary'

import { FancyTitle } from '@/components/fancy-title'
import { TrackItemList } from '@/components/consent/TrackItemList'
import { ActiveFilterChips } from '@/components/products/active-filter-chips'
import { BreadcrumbBar } from '@/components/products/breadcrumb-bar'
import { CatalogPagination } from '@/components/products/catalog-pagination'
import { CollectionToolbar } from '@/components/products/collection-toolbar'
import { ProductFilters } from '@/components/products/product-filters'
import { ProductGrid } from '@/components/products/product-grid'
import { SectionDecor } from '@/components/ui/section-decor'
import { getT } from '@/i18n/server'
import {
  buildCatalogUrl,
  catalogQueryToSearchInput,
  getFilterCategories,
  parseCatalogQuery,
  slimProductsForGrid,
  type RawSearchParams,
} from '@/lib/catalog-filters'
import { client, type Collection, type ProductSearchInput } from '@/lib/client'

import NotFoundPage from '../../not-found'
import CollectionLoading from './loading'

// Force dynamic rendering to avoid build-time API calls
export const dynamic = 'force-dynamic'

type CatalogKind = 'collection' | 'category' | 'all'

type CatalogRef = {
  collection: Collection
  kind: CatalogKind
}

const fetchCatalogMetaCached = unstable_cache(
  async (slug: string): Promise<CatalogRef | null> => {
    const [collection, category] = await Promise.all([
      client.getCollectionMeta(slug),
      client.getCategoryMeta(slug),
    ])

    if (collection) return { kind: 'collection', collection }
    if (category) return { kind: 'category', collection: category as unknown as Collection }
    return null
  },
  ['catalog-meta'],
  { revalidate: 300, tags: ['categories', 'collections'] },
)

/**
 * Resolves a `/collections/[slug]` URL to either a real collection, a category
 * (the mega-menu routes both here), or the synthetic "all" catalog.
 *
 * Wrapped in `React.cache` so `generateMetadata` and `CollectionPageContent`
 * share a single lookup per request, backed by a 5-minute `unstable_cache`
 * that queries collection and category metadata in parallel.
 */
const resolveCatalog = cache(async (slug: string): Promise<CatalogRef | null> => {
  if (slug === 'all') {
    return {
      kind: 'all',
      collection: {
        id: 'all',
        name: 'All Products',
        slug: 'all',
        description: 'Browse the full catalog',
      } as Collection,
    }
  }

  return fetchCatalogMetaCached(slug)
})

export async function generateMetadata(props: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const params = await props.params
  const ref = await resolveCatalog(params.slug)

  if (!ref) return notFound()

  return {
    title: ref.collection.name,
    description: ref.collection.description || ref.collection.name,
    openGraph: {
      title: ref.collection.name,
      description: ref.collection.description || `${ref.collection.name} products`,
    },
    twitter: {
      title: ref.collection.name,
      description: ref.collection.description || `${ref.collection.name} products`,
    },
    alternates: {
      canonical: `/collections/${ref.collection.slug}`,
    },
  }
}

type CollectionPageProps = {
  params: Promise<{ slug: string }>
  searchParams: Promise<RawSearchParams>
}

const CollectionPageContent: React.FC<CollectionPageProps> = async ({ params, searchParams }) => {
  const { slug } = await params
  const rawSearchParams = await searchParams

  const ref = await resolveCatalog(slug)
  if (!ref) notFound()

  const basePath = `/collections/${slug}`
  const queryState = parseCatalogQuery(rawSearchParams)
  const searchInput: ProductSearchInput = {
    ...(catalogQueryToSearchInput(queryState, {
      kind: ref.kind,
      slug: ref.collection.slug,
    }) as ProductSearchInput),
    inStock: true,
  }

  const showCategories = ref.kind !== 'category'
  const [{ t }, searchResult, categories] = await Promise.all([
    getT('catalog'),
    client.searchProducts(searchInput),
    showCategories ? getFilterCategories() : Promise.resolve([]),
  ])

  const { products, filters, total, totalPages } = searchResult
  const gridProducts = slimProductsForGrid(products)
  const outOfRangePage = totalPages > 0 && queryState.page > totalPages

  return (
    <>
      <TrackItemList
        listId={ref.collection.slug}
        listName={ref.collection.name}
        products={gridProducts}
      />
      <BreadcrumbBar
        segments={[
          {
            name: ref.collection.name,
            href: basePath,
          },
        ]}
      />

      <div className="mx-auto max-w-[1280px] px-5 py-8 md:py-10">
        <section className="mb-8">
          <h2 className="flex items-center text-3xl font-bold uppercase">
            <SectionDecor />
            <FancyTitle label={ref.collection.name} />
          </h2>
          {ref.collection.description && (
            <p className="mt-2 text-sm text-muted-foreground">{ref.collection.description}</p>
          )}
        </section>

        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          <aside className="hidden md:col-span-3 md:block">
            <ProductFilters
              basePath={basePath}
              categories={categories}
              facets={filters}
              showCategories={ref.kind !== 'category'}
            />
          </aside>

          <div className="md:col-span-9">
            <CollectionToolbar
              activeSort={queryState.sort}
              total={total}
              page={queryState.page}
              limit={queryState.limit}
              basePath={basePath}
              categories={categories}
              facets={filters}
              showCategories={ref.kind !== 'category'}
            />

            <ActiveFilterChips
              basePath={basePath}
              state={queryState}
              facets={filters}
              categories={categories}
            />

            {gridProducts.length > 0 ? (
              <>
                <ProductGrid
                  products={gridProducts}
                  variant="primary"
                  listId={ref.collection.slug}
                  listName={ref.collection.name}
                />
                <CatalogPagination
                  basePath={basePath}
                  state={queryState}
                  totalPages={totalPages}
                />
              </>
            ) : outOfRangePage ? (
              <div className="py-16 text-center">
                <p className="text-lg text-muted-foreground">{t('pagination.outOfRange')}</p>
                <Link
                  href={buildCatalogUrl(basePath, queryState, { page: 1 })}
                  className="mt-4 inline-block font-semibold text-foreground underline underline-offset-4 hover:text-primary"
                >
                  {t('pagination.backToFirst')}
                </Link>
              </div>
            ) : (
              <div className="py-16 text-center">
                <p className="text-lg text-muted-foreground">{t('empty.noMatch')}</p>
                <Link
                  href={basePath}
                  className="mt-4 inline-block font-semibold text-foreground underline underline-offset-4 hover:text-primary"
                >
                  {t('empty.clearFilters')}
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  )
}

export default function CollectionPage(props: CollectionPageProps) {
  return (
    <ErrorBoundary errorComponent={NotFoundPage}>
      <Suspense fallback={<CollectionLoading />}>
        <CollectionPageContent {...props} />
      </Suspense>
    </ErrorBoundary>
  )
}

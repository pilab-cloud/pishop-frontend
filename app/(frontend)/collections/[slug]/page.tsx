import { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { FancyTitle } from '@/components/fancy-title'
import { BreadcrumbBar } from '@/components/products/breadcrumb-bar'
import { ProductGrid } from '@/components/products/product-grid'
import { ProductFilters } from '@/components/products/product-filters'
import { CollectionToolbar } from '@/components/products/collection-toolbar'
import { SectionDecor } from '@/components/ui/section-decor'
import { ErrorBoundary } from 'next/dist/client/components/error-boundary'
import React from 'react'
import NotFoundPage from '../../not-found'

import { client, type Collection, type Product } from '@/lib/client'
import { getFilterCategories } from '@/lib/catalog-filters'

// Force dynamic rendering to avoid build-time API calls
export const dynamic = 'force-dynamic'

const SORT_OPTIONS: Record<string, { sortBy: string; sortOrder?: string }> = {
  newest: { sortBy: 'NEWEST' },
  price_high_to_low: { sortBy: 'PRICE_HIGH_TO_LOW' },
  price_low_to_high: { sortBy: 'PRICE_LOW_TO_HIGH' },
  best_selling: { sortBy: 'BEST_SELLING' },
}

type CatalogKind = 'collection' | 'category' | 'all'

type CatalogRef = {
  collection: Collection
  kind: CatalogKind
}

export type CollectionFilters = {
  category?: string
  minPrice?: number
  maxPrice?: number
  inStock?: boolean
  sort?: string
}

/**
 * Resolves a `/collections/[slug]` URL to either a real collection, a category
 * (the mega-menu routes both here), or the synthetic "all" catalog.
 */
async function resolveCatalog(slug: string): Promise<CatalogRef | null> {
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

  const collection = await client.getCollection(slug)
  if (collection) return { kind: 'collection', collection }

  const category = await client.getCategory(slug)
  if (category) return { kind: 'category', collection: category as unknown as Collection }

  return null
}

async function getCatalogProducts(
  ref: CatalogRef,
  filters: CollectionFilters,
): Promise<Product[]> {
  const sortOption = filters.sort ? SORT_OPTIONS[filters.sort] : undefined

  const { products } = await client.searchProducts({
    ...(ref.kind === 'collection' ? { collection: ref.collection.slug } : {}),
    ...(ref.kind === 'category' ? { category: ref.collection.slug } : {}),
    ...(filters.category ? { category: filters.category } : {}),
    ...(filters.minPrice !== undefined ? { priceMin: filters.minPrice } : {}),
    ...(filters.maxPrice !== undefined ? { priceMax: filters.maxPrice } : {}),
    ...(filters.inStock ? { inStock: true } : {}),
    sortBy: sortOption?.sortBy as never,
    sortOrder: sortOption?.sortOrder as never,
    pagination: { page: 1, limit: 100 },
  })

  return products
}

function parseFilters(searchParams: Record<string, string | undefined>): CollectionFilters {
  const minPrice = searchParams.minPrice ? Number(searchParams.minPrice) : undefined
  const maxPrice = searchParams.maxPrice ? Number(searchParams.maxPrice) : undefined

  return {
    category: searchParams.category,
    minPrice: Number.isFinite(minPrice) ? minPrice : undefined,
    maxPrice: Number.isFinite(maxPrice) ? maxPrice : undefined,
    inStock: searchParams.inStock === 'true',
    sort: searchParams.sort,
  }
}

export async function generateMetadata(props: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const params = await props.params
  const ref = await resolveCatalog(params.slug as string)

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
  searchParams: Promise<Record<string, string | undefined>>
}

const CollectionPageContent: React.FC<CollectionPageProps> = async ({ params, searchParams }) => {
  const { slug } = await params
  const rawSearchParams = await searchParams

  const ref = await resolveCatalog(slug)
  if (!ref) notFound()

  const filters = parseFilters(rawSearchParams)
  const [products, categories] = await Promise.all([
    getCatalogProducts(ref, filters),
    getFilterCategories(),
  ])

  return (
    <>
      <BreadcrumbBar
        segments={[
          {
            name: ref.collection.name,
            href: `/collections/${ref.collection.slug}`,
          },
        ]}
      />

      <div className="max-w-[1280px] mx-auto px-5 py-8 md:py-10">
        <section className="mb-8">
          <h2 className="flex items-center uppercase text-3xl font-bold">
            <SectionDecor />
            <FancyTitle label={ref.collection.name} />
          </h2>
          {ref.collection.description && (
            <p className="mt-2 text-sm text-muted-foreground">{ref.collection.description}</p>
          )}
        </section>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-3">
            <ProductFilters
              basePath={`/collections/${slug}`}
              categories={categories}
              showCategories={ref.kind !== 'category'}
            />
          </div>

          <div className="md:col-span-9">
            <CollectionToolbar activeSort={filters.sort} />
            {products.length > 0 ? (
              <ProductGrid products={products} variant="primary" />
            ) : (
              <div className="py-16 text-center">
                <p className="text-lg text-muted-foreground">No products match these filters.</p>
                <a href={`/collections/${slug}`} className="mt-4 inline-block text-primary hover:underline">
                  Clear filters
                </a>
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
      <CollectionPageContent {...props} />
    </ErrorBoundary>
  )
}

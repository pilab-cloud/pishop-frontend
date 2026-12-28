import type { Metadata } from 'next'

import { ProductProvider } from '@/components/product/product-context'
import { ProductTabs, SectionTitle } from '@/components/product/product-tabs'
import { BreadcrumbBar } from '@/components/products/breadcrumb-bar'
import { MiniProductList } from '@/components/products/mini-product-list'
import { ProductGrid } from '@/components/products/product-grid'
import { getSiteBaseUrl, ogLocale, storeConfig } from '@/config/store.config'
import { client } from '@/lib/client'
import type { Product as GraphQLProduct } from '@/lib/client/types'
import {
  buildBreadcrumbJsonLd,
  buildProductJsonLd,
  buildProductMetadata,
  buildProductOgMetaTags,
  safeJsonLd,
  type ProductSeoContext,
} from '@/lib/product-seo'
import { unstable_cache } from 'next/cache'
import { notFound } from 'next/navigation'
import { cache } from 'react'
import { BaseProduct } from './base-product'

function getProductSeoContext(): ProductSeoContext {
  const baseUrl = getSiteBaseUrl()
  const allowLocalhostImages =
    process.env.NODE_ENV !== 'production' &&
    /^http:\/\/(localhost|127\.0\.0\.1)\b/i.test(baseUrl)

  return {
    baseUrl,
    storeName: storeConfig.name,
    defaultCurrency: storeConfig.defaultCurrency,
    ogLocale: ogLocale(storeConfig.defaultLocale),
    twitterCreator: storeConfig.twitter.creator,
    twitterSite: storeConfig.twitter.site,
    allowLocalhostImages,
    merchant: storeConfig.merchant,
  }
}

// ISR: cache full rendered HTML for 30 minutes and support instant on-demand
// revalidation via POST /api/revalidate (by slug or `products` tag).
// Exporting `generateStaticParams` (even empty) opts this dynamic segment into
// Next.js's on-demand ISR Full Route Cache instead of per-request dynamic SSR.
export const revalidate = 1800
export const dynamicParams = true

export async function generateStaticParams(): Promise<Array<{ slug: string }>> {
  return []
}

function trimProductForCard(product: GraphQLProduct): GraphQLProduct {
  return {
    ...product,
    images: product.images?.length ? [product.images[0]] : [],
  }
}

/**
 * Single globally cached shelf pool shared across all product pages.
 * Previously both `RelatedSection` and `MiniLists` keyed `unstable_cache` by
 * `product.id` and ran two separate `GetProducts` queries per unique product.
 */
const getCatalogShelfProducts = unstable_cache(
  async (): Promise<GraphQLProduct[]> => {
    try {
      const products = await client.getProductCards({ limit: 13 })
      return products.map(trimProductForCard)
    } catch (error) {
      console.error('Error fetching catalog shelf products:', error)
      return []
    }
  },
  ['catalog-shelf-products'],
  {
    revalidate: 1800,
    tags: ['products', 'catalog-shelf'],
  },
)

class ProductNotFoundError extends Error {
  constructor(slug: string) {
    super(`Product not found: ${slug}`)
    this.name = 'ProductNotFoundError'
  }
}

/**
 * Per-request memoized (`React.cache`) + cross-request cached (`unstable_cache`)
 * product lookup tagged both globally (`products`) and per slug (`product:<slug>`).
 * Missing/errored lookups throw inside `unstable_cache` so 404s are never cached.
 */
const getProduct = cache(async (slug: string): Promise<GraphQLProduct | null> => {
  try {
    return await unstable_cache(
      async (): Promise<GraphQLProduct> => {
        const product = await client.getProduct(slug)
        if (!product) {
          throw new ProductNotFoundError(slug)
        }
        return product
      },
      ['product', slug],
      {
        revalidate: 1800,
        tags: ['products', `product:${slug}`],
      },
    )()
  } catch (error) {
    if (error instanceof ProductNotFoundError) {
      return null
    }
    throw error
  }
})

export async function generateMetadata(props: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const params = await props.params
  const product = await getProduct(params.slug)

  if (!product) notFound()

  return buildProductMetadata(product, getProductSeoContext())
}

export default async function ProductPage(props: { params: Promise<{ slug: string }> }) {
  const { slug } = await props.params

  // Run product fetch and global shelf fetch concurrently (no waterfall on cold miss).
  const [product, shelfPool] = await Promise.all([getProduct(slug), getCatalogShelfProducts()])

  if (!product) notFound()

  const seoContext = getProductSeoContext()
  const productOgMetaTags = buildProductOgMetaTags(product, seoContext)
  const productJsonLd = buildProductJsonLd(product, seoContext)

  const breadcrumbSegments: Array<{ name: string; href: string }> = []

  if (product.category) {
    if (product.category.parent) {
      breadcrumbSegments.push({
        name: product.category.parent.name,
        href: `/collections/${product.category.parent.slug}`,
      })
    }
    breadcrumbSegments.push({
      name: product.category.name,
      href: `/collections/${product.category.slug}`,
    })
  } else if (product.collections && product.collections.length > 0) {
    breadcrumbSegments.push({
      name: product.collections[0].name,
      href: `/collections/${product.collections[0].slug}`,
    })
  }

  breadcrumbSegments.push({
    name: product.name,
    href: `/product/${product.slug}`,
  })

  const breadcrumbJsonLd = buildBreadcrumbJsonLd(breadcrumbSegments, seoContext.baseUrl)

  const otherProducts = shelfPool.filter((p) => p.id !== product.id)
  const relatedProducts = otherProducts.slice(0, 4)
  const miniShelf = otherProducts.slice(0, 9)

  return (
    <>
      {productOgMetaTags.map((tag) => (
        <meta key={tag.property} property={tag.property} content={tag.content} />
      ))}
      <BreadcrumbBar segments={breadcrumbSegments} />
      <script
        dangerouslySetInnerHTML={{
          __html: safeJsonLd(productJsonLd),
        }}
        type="application/ld+json"
      />
      <script
        dangerouslySetInnerHTML={{
          __html: safeJsonLd(breadcrumbJsonLd),
        }}
        type="application/ld+json"
      />
      <div className="mx-auto max-w-[1280px] px-4">
        <ProductProvider>
          <BaseProduct product={product} />
        </ProductProvider>

        <ProductTabs product={product} />

        {relatedProducts.length > 0 && (
          <section className="pb-12">
            <SectionTitle label="Related Products" />
            <ProductGrid products={relatedProducts} />
          </section>
        )}
      </div>

      {miniShelf.length >= 3 && (
        <MiniProductList
          featureProducts={miniShelf.slice(0, 3)}
          topReviewProducts={miniShelf.slice(3, 6)}
          popularProducts={miniShelf.slice(6, 9)}
        />
      )}
    </>
  )
}

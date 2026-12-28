import type { Metadata } from 'next'

import { ProductProvider } from '@/components/product/product-context'
import { ProductTabs, SectionTitle } from '@/components/product/product-tabs'
import { BreadcrumbBar } from '@/components/products/breadcrumb-bar'
import { MiniProductList } from '@/components/products/mini-product-list'
import { ProductGrid } from '@/components/products/product-grid'
import { client } from '@/lib/client'
import type { Product as GraphQLProduct } from '@/lib/client/types'
import { HIDDEN_PRODUCT_TAG } from '@/lib/constants'
import { unstable_cache } from 'next/cache'
import { notFound } from 'next/navigation'
import { cache } from 'react'
import { Product as SchemaProduct, WithContext } from 'schema-dts'
import { BaseProduct } from './base-product'

const baseUrl = process.env.SITE_BASE_URL || 'https://shop.pilab.hu'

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

  const tagFieldContainsHiddenTag = (tags: string[] | undefined) => {
    if (tags && Array.isArray(tags)) {
      return tags.includes(HIDDEN_PRODUCT_TAG)
    }
    return false
  }

  const indexable = !tagFieldContainsHiddenTag(product.tags)
  const featuredImage = product.images?.[0]

  const ogImage = {
    url: featuredImage?.url
      ? `${baseUrl}${featuredImage.url}`
      : `${baseUrl}/product/${product.slug}/opengraph-image`,
    width: featuredImage?.width || 1200,
    height: featuredImage?.height || 630,
    alt: featuredImage?.altText || product.name,
  }

  return {
    title: product.name,
    description: product.shortDescription || product.description || '',
    alternates: {
      canonical: `${baseUrl}/product/${product.slug}`,
    },
    robots: {
      index: indexable,
      follow: indexable,
      googleBot: {
        index: indexable,
        follow: indexable,
      },
    },
    openGraph: {
      images: [ogImage],
      description: product.shortDescription || product.description || '',
    },
    other: {
      'og:site_name': 'PiShop',
      'og:type': 'product',
      'product:brand': 'Pilab',
      'product:product_link': `${baseUrl}/product/${product.slug}`,
      'product:price': product.basePrice.amount.toString(),
      'product:plural_title': product.name,
    },
  }
}

export default async function ProductPage(props: { params: Promise<{ slug: string }> }) {
  const { slug } = await props.params

  // Run product fetch and global shelf fetch concurrently (no waterfall on cold miss).
  const [product, shelfPool] = await Promise.all([getProduct(slug), getCatalogShelfProducts()])

  if (!product) notFound()

  const isInStock = product.inventory
    ? (product.inventory.quantity && product.inventory.quantity > 0) ||
      product.inventory.allowBackorder
    : false

  const productJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.shortDescription || product.description,
    image: product.images?.[0]?.url,
    url: `${baseUrl}/product/${product.slug}`,
    offers: [
      {
        '@type': 'Offer',
        availability: isInStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
        priceCurrency: product.basePrice.currencyCode,
        price: product.basePrice.amount.toString(),
        url: `${baseUrl}/product/${product.slug}`,
        priceValidUntil: '2027-12-31',
      },
    ],
    brand: {
      '@type': 'Brand',
      name: 'Pilab',
    },
    sku: product.sku || product.id,
  } satisfies WithContext<SchemaProduct>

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

  const otherProducts = shelfPool.filter((p) => p.id !== product.id)
  const relatedProducts = otherProducts.slice(0, 4)
  const miniShelf = otherProducts.slice(0, 9)

  return (
    <>
      <BreadcrumbBar segments={breadcrumbSegments} />
      <script
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(productJsonLd),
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

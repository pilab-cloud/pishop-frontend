import type { Metadata } from 'next'

import { ProductProvider } from '@/components/product/product-context'
import { unstable_cache } from 'next/cache'
import { notFound } from 'next/navigation'
import { use } from 'react'
import { Product as SchemaProduct, WithContext } from 'schema-dts'
import { BaseProduct } from './base-product'
import { ProductTabs, SectionTitle } from '@/components/product/product-tabs'
import { ProductGrid } from '@/components/products/product-grid'
import { MiniProductList } from '@/components/products/mini-product-list'

const baseUrl = process.env.SITE_BASE_URL || 'https://shop.pilab.hu'

import { BreadcrumbBar } from '@/components/products/breadcrumb-bar'
import { client } from '@/lib/client'
import type { Product as GraphQLProduct } from '@/lib/client/types'
import { HIDDEN_PRODUCT_TAG } from '@/lib/constants'

// Next.js 16 ISR with better control
export const revalidate = 1800 // Revalidate every 30 minutes

const getProductRecommendations = (id: string) =>
  unstable_cache(
    async (): Promise<GraphQLProduct[]> => {
      try {
        const products = await client.getProducts({ limit: 8 })
        return products.filter((p) => p.id !== id).slice(0, 4)
      } catch (error) {
        console.error('Error fetching product recommendations:', error)
        return []
      }
    },
    ['product-recommendations', id],
    {
      revalidate: 3600, // Cache for 1 hour
      tags: ['products'],
    },
  )()

const getProduct = (slug: string) =>
  unstable_cache(
    async (): Promise<GraphQLProduct> => {
      const product = await client.getProduct(slug)
      if (!product) return notFound()

      return product
    },
    ['product', slug],
    {
      revalidate: 1800, // Cache for 30 minutes
      tags: ['products'],
    },
  )()

export async function generateMetadata(props: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const params = await props.params

  const product = await getProduct(params.slug)

  if (!product) return notFound()

  // Check if the product has a tag that indicates it should not be indexed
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
    description: product.description || product.shortDescription || '',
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
      description: product.description || product.shortDescription || '',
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

export default function ProductPage(props: { params: Promise<{ slug: string }> }) {
  const params = use(props.params)
  const product = use(getProduct(params.slug))

  if (!product) return notFound()

  const isInStock = product.inventory
    ? (product.inventory.quantity && product.inventory.quantity > 0) ||
      product.inventory.allowBackorder
    : false

  const productJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description || product.shortDescription,
    image: product.images?.[0]?.url,
    url: `https://shop.pilab.hu/product/${product.slug}`,
    offers: [
      {
        '@type': 'Offer',
        availability: isInStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
        priceCurrency: product.basePrice.currencyCode,
        price: product.basePrice.amount.toString(),
        url: `https://shop.pilab.hu/product/${product.slug}`,
        priceValidUntil: '2025-12-31',
      },
    ],
    brand: {
      '@type': 'Brand',
      name: 'Pilab',
    },
    sku: product.sku || product.id,
  } satisfies WithContext<SchemaProduct>

  const breadcrumbSegments: Array<{ name: string; href: string }> = []

  // Build breadcrumb segments: category hierarchy or collection, then product
  if (product.category) {
    // Add parent category if it exists
    if (product.category.parent) {
      breadcrumbSegments.push({
        name: product.category.parent.name,
        href: `/collections/${product.category.parent.slug}`,
      })
    }
    // Add category
    breadcrumbSegments.push({
      name: product.category.name,
      href: `/collections/${product.category.slug}`,
    })
  } else if (product.collections && product.collections.length > 0) {
    // Use first collection if no category
    breadcrumbSegments.push({
      name: product.collections[0].name,
      href: `/collections/${product.collections[0].slug}`,
    })
  }

  // Add product name as final segment
  breadcrumbSegments.push({
    name: product.name,
    href: `/product/${product.slug}`,
  })

  return (
    <ProductProvider>
      <>
        <BreadcrumbBar segments={breadcrumbSegments} />
        <script
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(productJsonLd),
          }}
          type="application/ld+json"
        />
        <div className="mx-auto max-w-[1280px] px-4">
          <BaseProduct product={product} />

          <ProductTabs product={product} />
          <RelatedSection productId={product.id} />
        </div>
        <MiniLists productId={product.id} />
      </>
    </ProductProvider>
  )
}

function RelatedSection({ productId }: { productId: string }) {
  const related = use(getProductRecommendations(productId))
  if (!related.length) return null

  return (
    <section className="pb-12">
      <SectionTitle label="Related Products" />
      <ProductGrid products={related} />
    </section>
  )
}

const getShelf = (id: string) =>
  unstable_cache(
    async (): Promise<GraphQLProduct[]> => {
      try {
        const products = await client.getProducts({ limit: 12 })
        return products.filter((p) => p.id !== id).slice(0, 9)
      } catch {
        return []
      }
    },
    ['product-shelf', id],
    { revalidate: 3600, tags: ['products'] },
  )()

function MiniLists({ productId }: { productId: string }) {
  const shelf = use(getShelf(productId))
  if (shelf.length < 3) return null

  return (
    <MiniProductList
      featureProducts={shelf.slice(0, 3)}
      topReviewProducts={shelf.slice(3, 6)}
      popularProducts={shelf.slice(6, 9)}
    />
  )
}

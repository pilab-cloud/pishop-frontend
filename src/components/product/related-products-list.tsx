import { TrackItemList } from '@/components/consent/TrackItemList'
import { Product } from '@/lib/client'
import Link from 'next/link'
import Image from 'next/image'

interface RelatedProductsListProps {
  products: Product[]
}

export const RelatedProductsList = ({ products }: RelatedProductsListProps) => {
  if (!products || products.length === 0) {
    return null
  }

  return (
    <div className="mt-8">
      <TrackItemList listId="related-products" listName="Related Products" products={products} />
      <h2 className="mb-4 text-2xl font-bold">Related Items</h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {products.map((product) => (
          <Link
            key={product.id}
            href={`/product/${product.slug}`}
            className="block rounded-none border border-border bg-white p-4 dark:border-dana-gray dark:bg-cta"
          >
            {product.images && product.images.length > 0 && (
              <div className="relative h-40 w-full mb-2">
                <Image
                  src={product.images[0].url}
                  alt={product.images[0].altText || product.name}
                  fill
                  style={{ objectFit: 'contain' }}
                />
              </div>
            )}
            <h3 className="text-lg font-medium">{product.name}</h3>
            <p className="text-sm text-muted-foreground dark:text-muted-foreground">
              {product.description?.substring(0, 100)}...
            </p>
          </Link>
        ))}
      </div>
    </div>
  )
}

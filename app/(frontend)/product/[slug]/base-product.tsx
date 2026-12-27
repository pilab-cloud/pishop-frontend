import { Gallery } from '@/components/product/gallery'
import { ProductDescription } from '@/components/product/product-description'
import { TrackViewItem } from '@/components/consent/TrackViewItem'
import type { Product } from '@/lib/client'

export const BaseProduct = ({ product }: { product: Product }) => {
  return (
    <div
      className="grid grid-cols-1 gap-6 bg-background py-6 lg:grid-cols-12 lg:items-start lg:gap-10 lg:py-10"
      itemScope
      itemType="https://schema.org/Product"
    >
      <TrackViewItem product={product} />
      <div className="min-w-0 lg:col-span-7">
        <Gallery
          images={
            product.images?.map((image) => ({
              src: image.url || '',
              altText: image.altText || product.name,
            })) || []
          }
        />
      </div>
      <div className="min-w-0 lg:col-span-5">
        <ProductDescription product={product} />
      </div>
    </div>
  )
}

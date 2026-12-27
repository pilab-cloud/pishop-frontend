import Image from 'next/image'
import Link from 'next/link'
import { MdRefresh, MdFavoriteBorder, MdShoppingCart } from 'react-icons/md'
import { FancyTitle } from './fancy-title'
import { SectionDecor } from './ui/section-decor'
import { Product } from '@/lib/client'
import { formatCurrency } from '@/lib/formatCurrrency'

export type FeaturedProductSectionProps = {
  title?: string
  product?: Product
}

export const FeaturedProductSection = ({
  title = 'Featured Product',
  product,
}: FeaturedProductSectionProps) => {
  if (!product) return null

  return (
    <div className="relative overflow-hidden bg-white py-12 lg:py-14">
      <div className="mx-auto max-w-[1280px] px-5">
        <h2 className="mb-8 flex items-center font-heading text-2xl font-bold uppercase sm:text-3xl lg:mb-10 lg:text-4xl">
          <SectionDecor />
          <FancyTitle label={title} />
        </h2>

        <div className="relative flex flex-col items-center gap-8 bg-white lg:flex-row lg:justify-between lg:gap-12">
          {/* Faint background circle decor */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 z-0 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full border-[32px] border-border sm:h-[520px] sm:w-[520px] lg:h-[600px] lg:w-[600px] lg:border-[40px]"
          />

          {/* Left Side: Large Product & Thumbnails */}
          <div className="relative z-10 flex w-full flex-col items-center lg:w-1/2">
            <div className="relative mb-6 h-[240px] w-full max-w-[420px] sm:h-[300px] lg:mb-8 lg:h-[360px]">
              <Link href={`/product/${product.slug}`} className="block h-full w-full">
                <Image
                  src={product.images[0]?.url || '/images/headphone.webp'}
                  alt={product.images[0]?.altText || product.name}
                  fill
                  className="object-contain transition-transform duration-500 hover:scale-105"
                />
              </Link>
            </div>

            <div className="mb-6 text-center">
              <h3 className="mb-2 font-heading text-sm font-bold uppercase tracking-wider">
                <Link
                  href={`/product/${product.slug}`}
                  className="transition-colors hover:text-primary"
                >
                  {product.name}
                </Link>
              </h3>
              <p className="mx-auto line-clamp-2 max-w-xs text-xs text-muted-foreground">
                {product.shortDescription ||
                  product.description?.slice(0, 80) ||
                  'Product description'}
              </p>
            </div>

            {/* Color Thumbnails */}
            <div className="flex flex-wrap justify-center gap-3">
              {product.images.slice(0, 4).map((img, idx) => (
                <div
                  key={idx}
                  className="h-12 w-12 cursor-pointer rounded-full border border-border p-1 transition-colors hover:border-primary"
                >
                  <div className="relative h-full w-full overflow-hidden rounded-full bg-muted">
                    <Image
                      src={img.url || '/images/headphone.webp'}
                      alt={img.altText || 'color'}
                      fill
                      className="object-cover"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Side: Highlight card + thumbnails in normal flow */}
          <div className="relative z-10 flex w-full flex-col items-center justify-center gap-4 sm:flex-row lg:w-1/2 lg:justify-end">
            <div className="relative w-full max-w-sm bg-dana-dark p-6 text-white shadow-popover">
              {product.tags && product.tags.length > 0 && (
                <div className="absolute -left-2 -top-2 z-20 bg-destructive px-2 py-0.5 text-xs font-bold uppercase text-white">
                  {product.tags[0]}
                </div>
              )}

              <div className="text-xs font-bold uppercase text-primary">
                {product.category?.name || 'Product'}
              </div>
              <h4 className="mb-2 mt-1 line-clamp-2 font-heading text-lg font-bold">
                <Link href={`/product/${product.slug}`} className="transition-colors hover:text-primary">
                  {product.name}
                </Link>
              </h4>
              <p className="mb-4 line-clamp-2 text-xs text-dana-on-dark-muted">
                {product.shortDescription || product.description?.slice(0, 120)}
              </p>
              <p className="mb-4 text-sm font-bold uppercase">
                PRICE:{' '}
                <span className="text-primary">{formatCurrency(product.basePrice.amount)}</span>
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  aria-label="Compare product"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-dana-gray bg-dana-dark text-dana-on-dark transition-colors hover:bg-white hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <MdRefresh size={16} />
                </button>
                <button
                  type="button"
                  aria-label="Add to wishlist"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-cta text-white transition-colors hover:bg-white hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <MdFavoriteBorder size={16} />
                </button>
                <Link
                  href={`/product/${product.slug}`}
                  aria-label="View product"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground transition-colors hover:bg-brand-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <MdShoppingCart size={16} />
                </Link>
              </div>
            </div>

            <div className="flex flex-row gap-3 sm:flex-col">
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className={`flex h-20 w-20 items-center justify-center rounded-sm p-2 sm:h-24 sm:w-24 ${
                    idx === 1
                      ? 'border-2 border-dana-gray bg-white shadow-popover'
                      : 'bg-muted transition-shadow hover:shadow-popover'
                  }`}
                >
                  <Image
                    src={product.images[idx]?.url || product.images[0]?.url || '/images/headphone.webp'}
                    alt={`Thumbnail ${idx + 1}`}
                    width={80}
                    height={80}
                    className="h-full w-full object-contain"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

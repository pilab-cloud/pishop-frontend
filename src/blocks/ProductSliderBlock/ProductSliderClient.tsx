'use client'

import { useRef } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { Product } from '@/lib/client'
import { formatCurrency } from '@/lib/formatCurrrency'

const COLUMN_WIDTHS: Record<string, string> = {
  '3': 'w-[75vw] max-w-[280px] sm:w-[calc(50%-8px)] sm:max-w-none lg:w-[calc(33.333%-11px)]',
  '4': 'w-[72vw] max-w-[260px] sm:w-[calc(50%-8px)] sm:max-w-none md:w-[calc(33.333%-11px)] lg:w-[calc(25%-12px)]',
  '5': 'w-[68vw] max-w-[240px] sm:w-[calc(50%-8px)] sm:max-w-none md:w-[calc(33.333%-11px)] lg:w-[calc(20%-13px)]',
}

function SliderProductTile({
  product,
  showPrice,
}: {
  product: Product
  showPrice: boolean
}) {
  const isOnSale = Boolean(
    product.compareAtPrice?.amount &&
      product.compareAtPrice.amount > (product.basePrice?.amount || 0),
  )

  return (
    <motion.div
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      whileHover={{ y: -4 }}
    >
      <Link
        href={`/product/${product.slug}`}
        className="group flex flex-col bg-white p-4 transition-shadow hover:shadow-popover"
      >
        <div className="relative mb-3 aspect-square overflow-hidden bg-muted">
          {product.images?.[0] && (
            <Image
              src={product.images[0].url}
              alt={product.images[0].altText || product.name}
              fill
              className="object-contain p-4 transition-transform duration-300 group-hover:scale-105"
            />
          )}
        </div>
        <h3 className="line-clamp-2 font-heading text-sm font-semibold text-foreground">
          {product.name}
        </h3>
        {showPrice && (
          <div className="mt-1 flex flex-wrap items-baseline gap-2">
            <p className={isOnSale ? 'font-bold text-destructive' : 'font-bold text-foreground'}>
              {formatCurrency(product.basePrice.amount, product.basePrice.currencyCode)}
            </p>
            {isOnSale && product.compareAtPrice && (
              <span className="text-xs text-muted-foreground line-through">
                {formatCurrency(product.compareAtPrice.amount, product.compareAtPrice.currencyCode)}
              </span>
            )}
          </div>
        )}
      </Link>
    </motion.div>
  )
}

export function ProductSliderClient({
  products,
  columns,
  showPrice,
}: {
  products: Product[]
  columns: string
  showPrice: boolean
}) {
  const scrollRef = useRef<HTMLDivElement>(null)

  const scrollByStep = (direction: -1 | 1) => {
    const el = scrollRef.current
    if (!el) return
    const step = Math.max(260, Math.round(el.clientWidth * 0.8))
    el.scrollBy({ left: direction * step, behavior: 'smooth' })
  }

  return (
    <div>
      {products.length > 1 && (
        <div className="mb-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => scrollByStep(-1)}
            aria-label="Previous products"
            className="inline-flex size-9 items-center justify-center rounded-full border border-border bg-background text-foreground transition-colors hover:border-cta focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => scrollByStep(1)}
            aria-label="Next products"
            className="inline-flex size-9 items-center justify-center rounded-full border border-border bg-background text-foreground transition-colors hover:border-cta focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <ChevronRight className="size-4" aria-hidden="true" />
          </button>
        </div>
      )}

      <div
        ref={scrollRef}
        className="scrollbar-hide -mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-4"
      >
        {products.map((product) => (
          <div
            key={product.id}
            className={`${COLUMN_WIDTHS[columns] || COLUMN_WIDTHS['4']} flex-shrink-0 snap-start`}
          >
            <SliderProductTile product={product} showPrice={showPrice} />
          </div>
        ))}
      </div>
    </div>
  )
}

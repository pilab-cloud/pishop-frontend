'use client'

import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowRight,
  Camera,
  Gamepad2,
  Headphones,
  Laptop,
  Smartphone,
  Tv,
  Watch,
  type LucideIcon,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { Product } from '@/lib/client'
import { formatCurrency } from '@/lib/formatCurrrency'
import { calculateDiscountPercent } from '@/lib/product-format'
import { cn } from '@/lib/utils'

const ICONS: Record<string, LucideIcon> = {
  headphones: Headphones,
  watch: Watch,
  smartphone: Smartphone,
  gamepad: Gamepad2,
  laptop: Laptop,
  tv: Tv,
  camera: Camera,
}

const gridVariants = {
  enter: (direction: 'left' | 'right') => ({
    x: direction === 'right' ? 32 : -32,
    opacity: 0,
  }),
  center: { x: 0, opacity: 1 },
  exit: (direction: 'left' | 'right') => ({
    x: direction === 'right' ? -32 : 32,
    opacity: 0,
  }),
}

const LABEL_TO_COLLECTION_SLUG: Record<string, string> = {
  'business laptops': 'business-laptops',
  ultrabooks: 'ultrabooks',
  workstations: 'workstations',
  'gaming laptops': 'gaming-laptops',
  chromebooks: 'chromebooks',
  laptops: 'laptops',
  headphones: 'headphones',
  'smart watches': 'smart-watches',
  watches: 'smart-watches',
  smartphones: 'smartphones',
  cameras: 'cameras',
}

export interface PopularProductCategory {
  label: string
  icon: string
  products: Product[]
}

function ProductTile({ product }: { product: Product }) {
  const discount = calculateDiscountPercent(
    product.basePrice?.amount || 0,
    product.compareAtPrice?.amount,
  )
  const isOnSale = discount !== null

  return (
    <Link
      href={`/product/${product.slug}`}
      className="group relative flex flex-col border border-dana-border bg-white p-4 transition-all hover:z-10 hover:border-cta hover:shadow-popover"
    >
      {discount !== null && (
        <span className="absolute left-3 top-3 z-10 bg-destructive px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white">
          -{discount}%
        </span>
      )}
      <div className="relative mb-3 aspect-square overflow-hidden bg-muted">
        {product.images?.[0] && (
          <Image
            src={product.images[0].url}
            alt={product.images[0].altText || product.name}
            fill
            sizes="(min-width: 768px) 25vw, 50vw"
            className="object-contain p-4 transition-transform duration-300 group-hover:scale-105"
          />
        )}
      </div>
      <h3 className="line-clamp-2 min-h-[2.5rem] font-heading text-sm font-semibold text-foreground transition-colors group-hover:text-primary">
        {product.name}
      </h3>
      <div className="mt-2 flex flex-wrap items-baseline gap-2">
        <p className={isOnSale ? 'font-bold text-destructive' : 'font-bold text-foreground'}>
          {formatCurrency(product.basePrice.amount, product.basePrice.currencyCode)}
        </p>
        {isOnSale && product.compareAtPrice && (
          <span className="text-xs text-muted-foreground line-through">
            {formatCurrency(product.compareAtPrice.amount, product.compareAtPrice.currencyCode)}
          </span>
        )}
      </div>
    </Link>
  )
}

export function PopularProductClient({ categories }: { categories: PopularProductCategory[] }) {
  const { t } = useTranslation('home')
  const [activeIndex, setActiveIndex] = useState(0)
  const [direction, setDirection] = useState<'left' | 'right'>('right')
  const active = categories[activeIndex]
  if (!active) return null

  const selectCategory = (index: number) => {
    if (index === activeIndex) return
    setDirection(index > activeIndex ? 'right' : 'left')
    setActiveIndex(index)
  }

  const activeSlug = LABEL_TO_COLLECTION_SLUG[active.label.trim().toLowerCase()]

  return (
    <div>
      {/* Labeled category tabs with icons */}
      {categories.length > 1 && (
        <div
          role="tablist"
          aria-label={t('categories.heading')}
          className="mb-6 flex flex-wrap items-center gap-2"
        >
          {categories.map((category, index) => {
            const Icon = ICONS[category.icon] || Headphones
            const isActive = index === activeIndex
            return (
              <button
                key={category.label + index}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => selectCategory(index)}
                className={cn(
                  'inline-flex items-center gap-2 border px-4 py-2 font-heading text-xs font-bold uppercase tracking-wide transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                  isActive
                    ? 'border-dana-darker bg-dana-darker text-primary'
                    : 'border-border bg-white text-foreground hover:border-cta',
                )}
              >
                <Icon className="size-4 shrink-0" aria-hidden="true" />
                <span>{category.label}</span>
              </button>
            )
          })}
        </div>
      )}

      {/* Product grid */}
      <div className="relative overflow-hidden">
        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={activeIndex}
            custom={direction}
            variants={gridVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{
              x: { type: 'spring', stiffness: 300, damping: 30 },
              opacity: { duration: 0.2 },
            }}
            className="grid grid-cols-2 gap-4 md:grid-cols-4"
          >
            {active.products.map((product) => (
              <ProductTile key={product.id} product={product} />
            ))}
          </motion.div>
        </AnimatePresence>
      </div>

      {activeSlug && (
        <div className="mt-6 flex justify-end">
          <Link
            href={`/collections/${activeSlug}`}
            className="group inline-flex items-center gap-1.5 font-heading text-xs font-bold uppercase tracking-wide text-foreground transition-colors hover:text-primary"
          >
            <span>{t('popular.viewCategory', { name: active.label })}</span>
            <ArrowRight
              className="size-4 transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>
      )}
    </div>
  )
}

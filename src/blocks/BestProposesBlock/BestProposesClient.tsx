'use client'

import { useMemo, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { Camera, Headphones, Laptop, Smartphone, Watch, type LucideIcon } from 'lucide-react'
import type { Product } from '@/lib/client'
import { formatCurrency } from '@/lib/formatCurrrency'
import { calculateDiscountPercent, getShortSummary } from '@/lib/product-format'
import { cn } from '@/lib/utils'

const BADGE_ICONS: Record<string, LucideIcon> = {
  headphones: Headphones,
  watch: Watch,
  smartphone: Smartphone,
  camera: Camera,
  laptop: Laptop,
}

const BADGE_COLORS: Record<string, string> = {
  red: 'bg-destructive',
  blue: 'bg-cta',
  green: 'bg-success',
}

export interface BestProposesTile {
  product: Product
  icon?: string | null
  color?: string | null
}

function CategoryBadge({ icon, color }: { icon?: string | null; color?: string | null }) {
  const Icon = (icon && BADGE_ICONS[icon]) || Headphones
  const tone = (color && BADGE_COLORS[color]) || BADGE_COLORS.red
  return (
    <span className="absolute left-3 top-3 z-10">
      <span
        aria-hidden="true"
        className={`absolute inset-0 -m-1 rounded-full opacity-50 animate-pulse ${tone}`}
      />
      <span className={`relative flex h-8 w-8 items-center justify-center text-white ${tone}`}>
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
    </span>
  )
}

function PriceLine({ product, small = false }: { product: Product; small?: boolean }) {
  const discount = calculateDiscountPercent(
    product.basePrice?.amount || 0,
    product.compareAtPrice?.amount,
  )
  const isOnSale = discount !== null

  return (
    <div className="mt-1.5 flex flex-wrap items-baseline gap-2">
      <p
        className={cn(
          'font-bold',
          small ? 'text-sm' : 'text-base',
          isOnSale ? 'text-destructive' : 'text-foreground',
        )}
      >
        {formatCurrency(product.basePrice.amount, product.basePrice.currencyCode)}
      </p>
      {isOnSale && product.compareAtPrice && (
        <span className="text-xs text-muted-foreground line-through">
          {formatCurrency(product.compareAtPrice.amount, product.compareAtPrice.currencyCode)}
        </span>
      )}
      {discount !== null && (
        <span className="bg-destructive px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">
          -{discount}%
        </span>
      )}
    </div>
  )
}

function ProductSummary({ product }: { product: Product }) {
  const summary = getShortSummary(product)
  if (!summary) return null
  return <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted-foreground">{summary}</p>
}

function LargeTile({ product, icon, color }: BestProposesTile) {
  return (
    <motion.div
      whileHover={{ y: -4 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      className="h-full"
    >
      <Link
        href={`/product/${product.slug}`}
        className="group relative flex h-full flex-col justify-center border border-border bg-white p-6 shadow-popover transition-colors hover:border-cta"
      >
        <CategoryBadge icon={icon} color={color} />
        <div className="relative mx-auto mb-4 h-56 w-56">
          {product.images?.[0] && (
            <Image
              src={product.images[0].url}
              alt={product.images[0].altText || product.name}
              fill
              sizes="(min-width: 768px) 280px, 224px"
              className="object-contain transition-transform duration-300 group-hover:scale-105"
            />
          )}
        </div>
        <h3 className="font-heading text-lg font-semibold text-foreground transition-colors group-hover:text-primary">
          {product.name}
        </h3>
        <PriceLine product={product} />
        <ProductSummary product={product} />
      </Link>
    </motion.div>
  )
}

function SmallTile({ product, icon, color }: BestProposesTile) {
  return (
    <motion.div
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      whileHover={{ y: -3 }}
    >
      <Link
        href={`/product/${product.slug}`}
        className="group relative flex items-center gap-4 border border-border bg-white p-4 shadow-popover transition-colors hover:border-cta"
      >
        <CategoryBadge icon={icon} color={color} />
        <div className="relative h-20 w-20 flex-shrink-0 bg-muted p-1">
          {product.images?.[0] && (
            <Image
              src={product.images[0].url}
              alt={product.images[0].altText || product.name}
              fill
              sizes="80px"
              className="object-contain p-1 transition-transform duration-300 group-hover:scale-105"
            />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="line-clamp-2 font-heading text-sm font-semibold text-foreground transition-colors group-hover:text-primary">
            {product.name}
          </h3>
          <PriceLine product={product} small />
        </div>
      </Link>
    </motion.div>
  )
}

function CarouselTile({ product, icon, color }: BestProposesTile) {
  return (
    <motion.div
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      whileHover={{ y: -4 }}
      className="w-64 flex-shrink-0"
    >
      <Link
        href={`/product/${product.slug}`}
        className="group relative flex h-full flex-col border border-border bg-white p-4 shadow-popover transition-colors hover:border-cta"
      >
        <CategoryBadge icon={icon} color={color} />
        <div className="relative mx-auto mb-3 h-40 w-40">
          {product.images?.[0] && (
            <Image
              src={product.images[0].url}
              alt={product.images[0].altText || product.name}
              fill
              sizes="160px"
              className="object-contain transition-transform duration-300 group-hover:scale-105"
            />
          )}
        </div>
        <h3 className="line-clamp-2 font-heading text-sm font-semibold text-foreground transition-colors group-hover:text-primary">
          {product.name}
        </h3>
        <PriceLine product={product} small />
      </Link>
    </motion.div>
  )
}

export function BestProposesClient({
  primary,
  secondary,
  tabs,
  layout,
}: {
  primary: BestProposesTile
  secondary: BestProposesTile[]
  tabs?: string[]
  layout?: 'grid' | 'carousel'
}) {
  const [activeTab, setActiveTab] = useState(0)

  const orderedTiles = useMemo(() => {
    const all = [primary, ...secondary]
    if (activeTab === 0 || all.length <= 1) return all
    if (activeTab === 1) {
      // Prioritize discounted / best-value items
      return [...all].sort((a, b) => {
        const da = calculateDiscountPercent(a.product.basePrice.amount, a.product.compareAtPrice?.amount) ?? 0
        const db = calculateDiscountPercent(b.product.basePrice.amount, b.product.compareAtPrice?.amount) ?? 0
        if (db !== da) return db - da
        return a.product.basePrice.amount - b.product.basePrice.amount
      })
    }
    // Rotate featured highlight for additional tabs
    const shift = activeTab % all.length
    return [...all.slice(shift), ...all.slice(0, shift)]
  }, [activeTab, primary, secondary])

  const activePrimary = orderedTiles[0] ?? primary
  const activeSecondary = orderedTiles.slice(1)

  const renderTabs = (extraClass?: string) => {
    if (!tabs || tabs.length === 0) return null
    return (
      <div role="tablist" className={cn('flex flex-wrap gap-4 text-sm font-semibold uppercase', extraClass)}>
        {tabs.map((label, i) => {
          const isSelected = i === activeTab
          return (
            <button
              key={label}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActiveTab(i)}
              className={cn(
                'pb-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                isSelected
                  ? 'border-b-2 border-primary text-foreground'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {label}
            </button>
          )
        })}
      </div>
    )
  }

  if (layout === 'carousel') {
    return (
      <div>
        {renderTabs('mb-6')}
        <div className="scrollbar-hide -mx-5 flex snap-x snap-mandatory gap-5 overflow-x-auto px-5 pb-4">
          {orderedTiles.map((tile) => (
            <CarouselTile
              key={tile.product.id}
              product={tile.product}
              icon={tile.icon}
              color={tile.color}
            />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="relative grid grid-cols-1 gap-6 md:grid-cols-2">
      {/* Decorative concentric circles */}
      <motion.div
        aria-hidden="true"
        animate={{ opacity: [0.4, 0.8, 0.4] }}
        transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -left-10 top-1/2 hidden h-[420px] w-[420px] -translate-y-1/2 rounded-full border border-border md:block"
      >
        <div className="absolute inset-8 rounded-full border border-border" />
        <div className="absolute inset-16 rounded-full border border-border" />
      </motion.div>

      {renderTabs('mb-4 md:absolute md:-top-12 md:right-0 md:mb-0')}

      <div className="relative z-10 min-h-[320px]">
        <LargeTile
          product={activePrimary.product}
          icon={activePrimary.icon}
          color={activePrimary.color}
        />
      </div>

      <div className="relative z-10 flex flex-col justify-center gap-4">
        {activeSecondary.map((tile) => (
          <SmallTile
            key={tile.product.id}
            product={tile.product}
            icon={tile.icon}
            color={tile.color}
          />
        ))}
      </div>
    </div>
  )
}

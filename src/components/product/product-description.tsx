'use client'

import Price from '@/components/price'
import { ColorSwatchSelector } from '@/components/product/color-swatch-selector'
import { useProduct, useUpdateURL } from '@/components/product/product-context'
import { QuantitySelector } from '@/components/product/quantity-selector'
import { SizeSelector } from '@/components/product/size-selector'
import { VariantSelector } from '@/components/product/variant-selector'
import { Button } from '@/components/ui/button'
import { productToGaItem, track } from '@/lib/analytics'
import type { Product } from '@/lib/client'
import {
  calculateDiscountPercent,
  getShortSummary,
  humanizeSpecKey,
  pickHighlightSpecs,
} from '@/lib/product-format'
import { cn } from '@/lib/utils'
import { useCartStore } from '@/store/cart-store'
import { useWishlistStore } from '@/store/wishlist-store'
import { AlertCircle, ArrowRight, Heart, Lock, ShieldCheck, ShoppingCart, Truck } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { type FC, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

type ProductDescriptionProps = {
  product: Product
}

export const ProductDescription: FC<ProductDescriptionProps> = ({ product }) => {
  const { t } = useTranslation('catalog')
  const { t: tCart } = useTranslation('cart')
  const addToCart = useCartStore((state) => state.addToCart)
  const wishlistIds = useWishlistStore((state) => state.productIds)
  const inWishlist = wishlistIds.includes(product.id)
  const [quantity, setQuantity] = useState(1)
  const [pendingAction, setPendingAction] = useState<'cart' | 'buy' | null>(null)
  const trackedOutOfStockIdRef = useRef<string | null>(null)
  const { state, updateOption } = useProduct()
  const updateURL = useUpdateURL()
  const router = useRouter()

  const trackQuantity = product?.inventory?.trackQuantity ?? false
  const stockQty = product?.inventory?.quantity ?? null
  const allowBackorder = product?.inventory?.allowBackorder ?? false
  const isOutOfStock =
    Boolean(product) &&
    (!product.isActive ||
      (trackQuantity && stockQty !== null && stockQty <= 0 && !allowBackorder))

  useEffect(() => {
    if (!product || !isOutOfStock) return
    if (trackedOutOfStockIdRef.current === product.id) return
    trackedOutOfStockIdRef.current = product.id
    track({
      name: 'view_out_of_stock',
      params: {
        item_id: product.id,
        item_name: product.name,
        ...(product.category?.name ? { item_category: product.category.name } : {}),
        currency: (product.basePrice?.currencyCode ?? 'HUF').toUpperCase(),
        value: product.basePrice?.amount ?? 0,
      },
    })
  }, [product, isOutOfStock])

  if (!product) return null

  const subtitle = product.category?.name || product.collections?.[0]?.name || ''
  const shortSummary = getShortSummary(product)
  const discountPercent = calculateDiscountPercent(
    product.basePrice.amount,
    product.compareAtPrice?.amount,
  )
  const highlightSpecs = pickHighlightSpecs(product.specifications, 6)
  const warrantySpec = product.specifications?.find((spec) => spec.key === 'warranty')
  const warrantyYears = warrantySpec ? parseInt(warrantySpec.value, 10) : 0

  const maxQty = trackQuantity && stockQty !== null && stockQty > 0 && !allowBackorder ? stockQty : undefined
  const isBusy = pendingAction !== null

  const availabilityLabel = isOutOfStock
    ? t('product.outOfStock')
    : trackQuantity && stockQty !== null && stockQty > 0
      ? t('product.inStockCount', { count: stockQty })
      : allowBackorder && trackQuantity && stockQty === 0
        ? t('product.backorderAvailable')
        : t('product.inStock')

  const getSpecLabel = (key: string, fallbackLabel: string) =>
    t(`product.specLabels.${key}`, {
      defaultValue: fallbackLabel && fallbackLabel !== key ? fallbackLabel : humanizeSpecKey(key),
    })

  const formatSpecValue = (key: string, value: string, unit?: string | null) => {
    const trimmed = value.trim()
    if (key === 'condition') {
      return t(`product.conditions.${trimmed}`, { defaultValue: trimmed })
    }
    if (trimmed === 'Yes') return t('product.yes')
    if (trimmed === 'No') return t('product.no')
    if (!unit) return trimmed
    const translatedUnit = unit === 'year' ? t('product.unitYear') : unit
    return `${trimmed} ${translatedUnit}`
  }

  const handleSizeSelect = (value: string) => {
    const newState = updateOption('size', value)
    updateURL(newState)
    track({
      name: 'select_variant',
      params: { item_id: product.id, option_name: 'size', option_value: value },
    })
  }

  const handleColorSelect = (value: string) => {
    const newState = updateOption('color', value)
    updateURL(newState)
    track({
      name: 'select_variant',
      params: { item_id: product.id, option_name: 'color', option_value: value },
    })
  }

  const handleAddToCart = async () => {
    if (isOutOfStock || isBusy) return
    setPendingAction('cart')
    try {
      await addToCart(product, quantity)
      if (useCartStore.getState().error) {
        toast.error(tCart('toast.addFailed'))
      } else {
        toast.success(tCart('toast.added', { name: product.name }))
      }
    } finally {
      setPendingAction(null)
    }
  }

  const handleBuyNow = async () => {
    if (isOutOfStock || isBusy) return
    setPendingAction('buy')
    track({
      name: 'buy_now',
      params: {
        currency: (product.basePrice?.currencyCode ?? 'HUF').toUpperCase(),
        value: (product.basePrice?.amount ?? 0) * quantity,
        items: [productToGaItem(product, { quantity })],
      },
    })
    try {
      await addToCart(product, quantity)
      if (useCartStore.getState().error) {
        toast.error(tCart('toast.addFailed'))
        return
      }
      router.push('/checkout')
    } finally {
      setPendingAction(null)
    }
  }

  const handleToggleWishlist = () => {
    const wasInWishlist = inWishlist
    useWishlistStore.getState().toggle(product.id)
    track({
      name: wasInWishlist ? 'remove_from_wishlist' : 'add_to_wishlist',
      params: {
        currency: product.basePrice?.currencyCode ?? 'HUF',
        value: product.basePrice?.amount ?? 0,
        items: [productToGaItem(product, { quantity: 1 })],
      },
    })
  }

  return (
    <div className="border-t border-border pt-6 lg:sticky lg:top-6 lg:border lg:bg-background lg:p-7">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 font-heading text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {subtitle && <span>{subtitle}</span>}
          {subtitle && product.sku && <span aria-hidden="true">·</span>}
          {product.sku && <span className="break-all">{t('product.sku')}: {product.sku}</span>}
        </div>
        <span
          className={cn(
            'shrink-0 rounded-sm px-2 py-0.5 text-xs font-bold',
            isOutOfStock
              ? 'bg-destructive/10 text-destructive'
              : allowBackorder && trackQuantity && stockQty === 0
                ? 'bg-muted text-foreground'
                : 'bg-success/10 text-success',
          )}
        >
          {availabilityLabel}
        </span>
      </div>

      <h1 className="font-heading text-xl font-bold leading-snug tracking-tight text-foreground sm:text-2xl">
        {product.name}
      </h1>

      <div className="mt-4 border-y border-border py-4">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <Price
            amount={product.basePrice.amount}
            currencyCode={product.basePrice.currencyCode}
            className={cn(
              'font-heading text-2xl font-bold sm:text-3xl',
              discountPercent !== null ? 'text-destructive' : 'text-foreground',
            )}
          />
          {product.compareAtPrice && discountPercent !== null && (
            <>
              <Price
                amount={product.compareAtPrice.amount}
                currencyCode={product.compareAtPrice.currencyCode}
                className="font-sans text-base text-muted-foreground line-through"
              />
              <span className="rounded-sm bg-destructive px-2 py-0.5 font-heading text-xs font-bold text-white">
                -{discountPercent}%
              </span>
            </>
          )}
        </div>
        <p className="mt-1 text-xs text-muted-foreground">{t('product.vatIncluded')}</p>
      </div>

      {shortSummary && (
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
          {shortSummary}
        </p>
      )}

      {highlightSpecs.length > 0 && (
        <div className="mt-5">
          <h2 className="mb-2 font-heading text-xs font-bold uppercase tracking-wider text-foreground">
            {t('product.highlights')}
          </h2>
          <dl className="grid grid-cols-2 gap-2">
            {highlightSpecs.map((spec) => (
              <div key={spec.key} className="min-w-0 border border-border bg-muted px-3 py-2">
                <dt className="truncate font-heading text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  {getSpecLabel(spec.key, spec.label)}
                </dt>
                <dd className="mt-0.5 truncate text-xs font-bold text-foreground">
                  {formatSpecValue(spec.key, spec.value, spec.unit)}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      {product.options && product.options.length > 0 && (
        <div className="mt-5 space-y-4">
          {product.options.some((opt) => opt.name.toLowerCase() === 'size') && (
            <div>
              <label className="mb-2 block font-heading text-xs font-bold uppercase tracking-wide text-foreground">
                {t('product.size')}
              </label>
              <SizeSelector
                optionGroups={product.options}
                variants={product.variants || []}
                selectedValue={state.size}
                onSelect={handleSizeSelect}
              />
            </div>
          )}

          {product.options.some((opt) => opt.name.toLowerCase() === 'color') && (
            <div>
              <label className="mb-2 block font-heading text-xs font-bold uppercase tracking-wide text-foreground">
                {t('product.color')}
              </label>
              <ColorSwatchSelector
                optionGroups={product.options}
                variants={product.variants || []}
                selectedValue={state.color}
                onSelect={handleColorSelect}
              />
            </div>
          )}

          {product.variants && product.variants.length > 1 && (
            <VariantSelector
              options={product.variants.flatMap((v) => v.options)}
              variants={product.variants}
            />
          )}
        </div>
      )}

      <div className="mt-6 space-y-3">
        {isOutOfStock && (
          <div
            role="status"
            className="border border-destructive/30 bg-destructive/5 p-4 text-sm text-foreground"
          >
            <div className="flex items-start gap-3">
              <AlertCircle
                className="mt-0.5 size-4 shrink-0 text-destructive"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="font-heading text-xs font-bold uppercase tracking-wide text-destructive">
                  {t('product.unavailableTitle')}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {t('product.unavailableDesc')}
                </p>
                <Link
                  href={
                    product.category?.slug
                      ? `/collections/${product.category.slug}`
                      : '/collections/all'
                  }
                  onClick={() =>
                    track({
                      name: 'select_content',
                      params: {
                        content_type: 'out_of_stock_browse_similar',
                        content_id: product.category?.slug || 'all',
                      },
                    })
                  }
                  className="mt-2.5 inline-flex items-center gap-1.5 font-heading text-xs font-bold uppercase tracking-wide text-foreground underline underline-offset-4 transition-colors hover:text-primary"
                >
                  <span>
                    {product.category?.name
                      ? t('product.browseSimilarIn', { category: product.category.name })
                      : t('product.browseAvailable')}
                  </span>
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        )}

        <div className="flex items-center gap-3">
          <QuantitySelector
            value={quantity}
            onChange={setQuantity}
            max={maxQty}
            disabled={isOutOfStock || isBusy}
          />
          <Button
            type="button"
            variant="gold"
            size="lg"
            onClick={() => void handleAddToCart()}
            disabled={isOutOfStock || isBusy}
            aria-busy={pendingAction === 'cart'}
            className="min-w-0 flex-1 px-4"
          >
            <ShoppingCart className="size-4 shrink-0" aria-hidden="true" />
            <span className="truncate">
              {pendingAction === 'cart'
                ? tCart('adding')
                : isOutOfStock
                  ? tCart('outOfStock')
                  : t('actions.addToCart')}
            </span>
          </Button>
        </div>

        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={() => void handleBuyNow()}
            disabled={isOutOfStock || isBusy}
            aria-busy={pendingAction === 'buy'}
            className="min-w-0 flex-1 px-4"
          >
            <span className="truncate">{t('product.buyNow')}</span>
          </Button>
          <Button
            type="button"
            variant={inWishlist ? 'default' : 'outline'}
            size="icon"
            onClick={handleToggleWishlist}
            className="size-12 shrink-0 rounded-none"
            aria-label={inWishlist ? t('product.removeFromWishlist') : t('product.addToWishlist')}
            aria-pressed={inWishlist}
          >
            <Heart className={cn('size-5', inWishlist && 'fill-current')} aria-hidden="true" />
          </Button>
        </div>
      </div>

      <ul className="mt-6 space-y-2 border-t border-border pt-4 text-xs text-muted-foreground">
        {warrantyYears > 0 && (
          <li className="flex items-center gap-2">
            <ShieldCheck className="size-4 shrink-0 text-foreground" aria-hidden="true" />
            <span>{t('product.warrantyBadge', { count: warrantyYears })}</span>
          </li>
        )}
        <li className="flex items-center gap-2">
          <Truck className="size-4 shrink-0 text-foreground" aria-hidden="true" />
          <span>{t('product.fastDelivery')}</span>
        </li>
        <li className="flex items-center gap-2">
          <Lock className="size-4 shrink-0 text-foreground" aria-hidden="true" />
          <span>{t('product.securePayment')}</span>
        </li>
      </ul>
    </div>
  )
}

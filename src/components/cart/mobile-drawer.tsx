'use client'

import { useTranslation } from 'react-i18next'
import { CartLine } from '@pishop/headless/cart-line'
import { CartSummary } from '@pishop/headless/cart-summary'
import { Minus, Plus, ShoppingBag, ShoppingCart, Trash2, X } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { memo, useEffect, useMemo, useRef, useState } from 'react'

import LoadingDots from '@/components/loading-dots'
import { Button } from '@/components/ui/button'
import { cartToGaPayload, track } from '@/lib/analytics'
import { cn } from '@/lib/utils'
import { useCartStore } from '@/store/cart-store'
import { CartItem as CartItemType } from '@/lib/client'
import { useCartLineActions } from './use-cart-line-actions'

interface CartItemProps {
  item: CartItemType
  onProductClick: () => void
}

const stepClass =
  'inline-flex size-8 shrink-0 items-center justify-center text-white transition-colors hover:bg-dana-gray hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-40'

const CartItem = memo(function CartItem({ item, onProductClick }: CartItemProps) {
  const { t } = useTranslation('cart')
  const actions = useCartLineActions()
  const [imgFailed, setImgFailed] = useState(false)
  const productUrl = `/product/${item.product.slug}`

  const thumb = item.variant?.images?.[0] || item.product.images?.[0]
  const thumbUrl = thumb?.url
  const thumbAlt = thumb?.altText || item.product.name

  return (
    <CartLine.Root
      item={item}
      {...actions}
      className="flex w-full flex-col border-b border-dana-gray py-3.5 first:pt-1 last:border-b-0"
    >
      <div className="flex w-full flex-row items-start gap-3">
        {/* Fixed square thumbnail — never squishes in flexbox */}
        <Link
          href={productUrl}
          onClick={onProductClick}
          className="relative flex size-[72px] shrink-0 items-center justify-center overflow-hidden rounded-none border border-dana-gray bg-background p-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          {thumbUrl && !imgFailed ? (
            <Image
              src={thumbUrl}
              alt={thumbAlt}
              width={72}
              height={72}
              className="h-full w-full object-contain"
              onError={() => setImgFailed(true)}
            />
          ) : (
            <ShoppingBag className="size-6 text-muted-foreground" aria-hidden="true" />
          )}
        </Link>

        {/* Right content column */}
        <div className="flex min-w-0 flex-1 flex-col justify-between gap-2.5">
          {/* Top row: title + remove */}
          <div className="flex items-start justify-between gap-2">
            <Link
              href={productUrl}
              onClick={onProductClick}
              className="min-w-0 flex-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <CartLine.Title className="line-clamp-2 block text-sm font-medium leading-snug text-white transition-colors hover:text-primary" />
              {item.variant?.name && (
                <span className="mt-0.5 block truncate text-xs text-dana-on-dark-muted">
                  {item.variant.name}
                </span>
              )}
            </Link>

            <CartLine.Remove
              aria-label={t('removeItem')}
              className="inline-flex size-7 shrink-0 items-center justify-center text-dana-on-dark-muted transition-colors hover:bg-dana-gray hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Trash2 className="size-4" aria-hidden="true" />
            </CartLine.Remove>
          </div>

          {/* Bottom row: quantity stepper + line price */}
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex h-8 shrink-0 flex-row items-center border border-dana-gray bg-dana-darker">
              <CartLine.QuantityStep step={-1} aria-label={t('reduceQty')} className={stepClass}>
                <Minus className="size-3.5" aria-hidden="true" />
              </CartLine.QuantityStep>
              <CartLine.Quantity className="min-w-7 px-1 text-center font-heading text-xs font-bold text-white" />
              <CartLine.QuantityStep step={1} aria-label={t('increaseQty')} className={stepClass}>
                <Plus className="size-3.5" aria-hidden="true" />
              </CartLine.QuantityStep>
            </div>

            <CartLine.Price className="whitespace-nowrap font-heading text-sm font-bold text-primary" />
          </div>
        </div>
      </div>
    </CartLine.Root>
  )
})

interface MobileCartDrawerProps {
  isOpen: boolean
  onClose: () => void
  onOpenChange?: (open: boolean) => void
}

export function MobileCartDrawer({ isOpen, onClose }: MobileCartDrawerProps) {
  const { t } = useTranslation('cart')
  const { cart, isLoading, init } = useCartStore()
  const router = useRouter()
  const trackedOpenRef = useRef(false)

  useEffect(() => {
    init()
  }, [init])

  useEffect(() => {
    if (!isOpen) {
      trackedOpenRef.current = false
      return
    }
    if (trackedOpenRef.current || !cart || cart.items.length === 0) return
    trackedOpenRef.current = true
    track({
      name: 'view_cart',
      params: cartToGaPayload(cart),
    })
  }, [isOpen, cart])

  // Close drawer on ESC key press
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isOpen) {
        onClose()
      }
    }

    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown)
    }

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen, onClose])

  // Lock body scroll while drawer is open
  useEffect(() => {
    if (!isOpen) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [isOpen])

  const items = cart?.items || []
  const totals = cart?.totals
  const itemCount = cart?.totals.itemCount || 0
  const hasItems = items.length > 0

  const sortedItems = useMemo(
    () => [...items].sort((a, b) => a.product.name.localeCompare(b.product.name)),
    [items],
  )

  const handleCheckout = () => {
    onClose()
    router.push('/checkout')
  }

  return (
    <>
      {/* Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Drawer */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('title')}
        aria-hidden={!isOpen}
        inert={!isOpen}
        className={cn(
          'fixed right-0 top-0 z-[60] h-full w-full max-w-sm transform bg-dana-dark text-white shadow-popover transition-transform duration-200 ease-out lg:hidden',
          isOpen
            ? 'visible translate-x-0 pointer-events-auto'
            : 'invisible translate-x-full pointer-events-none',
        )}
      >
        <div className="flex h-full flex-col">
          {/* Header */}
          <div className="flex h-12 shrink-0 items-center justify-between border-b border-dana-gray bg-dana-darker px-4">
            <div className="flex items-center gap-2">
              <h2 className="font-heading text-sm font-bold uppercase tracking-wider text-white">
                {t('title')}
              </h2>
              {itemCount > 0 && (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 font-heading text-[11px] font-bold text-primary-foreground">
                  {itemCount}
                </span>
              )}
            </div>
            <button
              type="button"
              aria-label={t('close')}
              onClick={onClose}
              className="inline-flex size-10 items-center justify-center text-white transition-colors hover:bg-dana-gray hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <X className="size-5 stroke-[1.9]" aria-hidden="true" />
            </button>
          </div>

          {/* Content */}
          <div className="min-h-0 flex-1 overflow-hidden">
            {isLoading && !hasItems ? (
              <div className="flex h-full w-full flex-col items-center justify-center">
                <LoadingDots className="bg-primary" />
              </div>
            ) : !hasItems ? (
              <div className="flex h-full w-full flex-col items-center justify-center gap-4 p-6 text-center">
                <ShoppingCart className="size-14 text-dana-on-dark-muted" aria-hidden="true" />
                <p className="text-base font-medium text-dana-on-dark">{t('emptyShort')}</p>
                <Button asChild variant="gold" size="sm" onClick={onClose}>
                  <Link href="/collections/all">{t('continueShopping')}</Link>
                </Button>
              </div>
            ) : (
              <div className="flex h-full flex-col">
                {/* Cart Items */}
                <ul className="flex-1 overflow-y-auto px-4 py-2">
                  {sortedItems.map((item) => (
                    <CartItem key={item.id} item={item} onProductClick={onClose} />
                  ))}
                </ul>

                {/* Cart Summary */}
                <div className="shrink-0 border-t border-dana-gray bg-dana-darker p-4">
                  <CartSummary.Root totals={totals} className="space-y-1.5 text-sm text-dana-on-dark">
                    <CartSummary.Line
                      kind="subtotal"
                      always
                      className="flex items-center justify-between"
                    >
                      <CartSummary.Label>{t('subtotal')}</CartSummary.Label>
                      <CartSummary.Value className="text-white" />
                    </CartSummary.Line>
                    <CartSummary.Line
                      kind="tax"
                      always
                      className="flex items-center justify-between"
                    >
                      <CartSummary.Label>{t('taxes')}</CartSummary.Label>
                      <CartSummary.Value className="text-white" />
                    </CartSummary.Line>
                    <CartSummary.Line
                      kind="shipping"
                      always
                      className="flex items-center justify-between"
                    >
                      <CartSummary.Label>{t('shipping')}</CartSummary.Label>
                      <CartSummary.Value
                        fallback={t('shippingFallback')}
                        className="text-white data-[empty=true]:text-xs data-[empty=true]:text-dana-on-dark-muted"
                      />
                    </CartSummary.Line>
                    <CartSummary.Line
                      kind="total"
                      always
                      className="flex items-center justify-between border-t border-dana-gray pt-2 font-heading text-base font-bold uppercase text-white"
                    >
                      <CartSummary.Label>{t('total')}</CartSummary.Label>
                      <CartSummary.Value className="text-primary" />
                    </CartSummary.Line>
                  </CartSummary.Root>

                  <div className="mt-4 grid grid-cols-2 gap-2">
                    <Button asChild variant="outline-dark" onClick={onClose} className="w-full px-3">
                      <Link href="/cart">{t('viewCart')}</Link>
                    </Button>
                    <Button
                      type="button"
                      variant="gold"
                      onClick={handleCheckout}
                      className="w-full px-3"
                      disabled={!hasItems}
                    >
                      <ShoppingCart className="size-4" aria-hidden="true" />
                      {t('checkout', { ns: 'common' })}
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  )
}

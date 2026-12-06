'use client'

import { useTranslation } from 'react-i18next'
import { CartLine } from '@pishop/headless/cart-line'
import { CartSummary } from '@pishop/headless/cart-summary'
import { MinusIcon, PlusIcon, ShoppingCartIcon as CartIcon, X } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { memo, useEffect, useMemo } from 'react'

import LoadingDots from '@/components/loading-dots'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useCartStore } from '@/store/cart-store'
import { CartItem as CartItemType } from '@/lib/client'
import { SiX } from 'react-icons/si'
import { useCartLineActions } from './use-cart-line-actions'

interface CartItemProps {
  item: CartItemType
  onProductClick: () => void
}

const stepClass =
  'flex h-full min-w-[36px] max-w-[36px] flex-none items-center justify-center rounded-full p-2 transition-all duration-200 hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-60'

const CartItem = memo(function CartItem({ item, onProductClick }: CartItemProps) {
  const { t } = useTranslation('cart')
  const actions = useCartLineActions()
  const productUrl = `/product/${item.product.slug}`

  return (
    <CartLine.Root
      item={item}
      {...actions}
      className="flex w-full flex-col border-b border-dana-gray"
    >
      <div className="relative flex w-full flex-row justify-between px-1 py-4">
        <div className="absolute z-40 -ml-1 -mt-2">
          <CartLine.Remove
            aria-label={t('removeItem')}
            className="flex h-[24px] w-[24px] items-center justify-center rounded-full bg-dana-gray disabled:cursor-not-allowed disabled:opacity-60"
          >
            <X className="mx-[1px] h-4 w-4 text-white dark:text-black" />
          </CartLine.Remove>
        </div>
        <div className="flex flex-row">
          <div className="relative h-16 w-16 overflow-hidden rounded-none border border-dana-gray bg-dana-gray">
            <CartLine.Image>
              {(image) => (
                <Image
                  className="h-full w-full object-cover"
                  width={64}
                  height={64}
                  alt={image.alt}
                  src={image.url}
                />
              )}
            </CartLine.Image>
          </div>
          <Link
            href={productUrl}
            onClick={onProductClick}
            className="z-30 ml-2 flex flex-row space-x-4"
          >
            <div className="flex flex-1 flex-col text-base">
              <CartLine.Title className="leading-tight text-white" />
              <CartLine.Description className="text-sm text-muted-foreground" />
            </div>
          </Link>
        </div>
        <div className="flex h-16 flex-col justify-between">
          <CartLine.Price className="flex justify-end space-y-2 text-right text-sm text-white" />
          <div className="ml-auto flex h-9 flex-row items-center rounded-full border border-dana-gray">
            <CartLine.QuantityStep step={-1} aria-label={t('reduceQty')} className={stepClass}>
              <MinusIcon className="h-4 w-4 dark:text-muted-foreground" />
            </CartLine.QuantityStep>
            <CartLine.Quantity className="w-6 text-center text-sm text-white" />
            <CartLine.QuantityStep step={1} aria-label={t('increaseQty')} className={stepClass}>
              <PlusIcon className="h-4 w-4 dark:text-muted-foreground" />
            </CartLine.QuantityStep>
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

  useEffect(() => {
    init()
  }, [init])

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
      {isOpen && <div className="fixed inset-0 z-40 bg-black/50 sm:hidden" onClick={onClose} />}

      {/* Drawer */}
      <div
        className={cn(
          'fixed right-0 top-0 z-50 h-full w-full max-w-sm transform bg-cta text-white transition-transform duration-300 ease-in-out sm:hidden',
          isOpen ? 'translate-x-0' : 'translate-x-full',
        )}
      >
        <div className="flex h-full flex-col">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-dana-gray p-4">
            <h2 className="text-lg font-semibold text-white">{t('title')}</h2>
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              className="h-8 w-8 text-white hover:bg-dana-dark"
            >
              <SiX className="h-4 w-4" />
            </Button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-hidden">
            {isLoading && !hasItems ? (
              <div className="flex h-full w-full flex-col items-center justify-center">
                <LoadingDots className="bg-cta dark:bg-white" />
              </div>
            ) : !hasItems ? (
              <div className="flex h-full w-full flex-col items-center justify-center p-6">
                <CartIcon className="h-16 w-16 text-muted-foreground" />
                <p className="mt-4 text-center text-lg font-medium text-dana-on-dark">
                  {t('emptyShort')}
                </p>
              </div>
            ) : (
              <div className="flex h-full flex-col">
                {/* Cart Items */}
                <ul className="flex-1 overflow-y-auto p-4">
                  {sortedItems.map((item) => (
                    <CartItem key={item.id} item={item} onProductClick={onClose} />
                  ))}
                </ul>

                {/* Cart Summary */}
                <div className="border-t border-dana-gray p-4">
                  <CartSummary.Root totals={totals} className="space-y-2 text-sm text-dana-on-dark">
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
                        className="text-white data-[empty=true]:text-xs data-[empty=true]:text-muted-foreground"
                      />
                    </CartSummary.Line>
                    <CartSummary.Line
                      kind="total"
                      always
                      className="flex items-center justify-between border-t border-dana-gray pt-2 text-base font-medium text-white"
                    >
                      <CartSummary.Label>{t('total')}</CartSummary.Label>
                      <CartSummary.Value className="text-white" />
                    </CartSummary.Line>
                  </CartSummary.Root>

                  <Button
                    onClick={handleCheckout}
                    className="mt-4 w-full bg-white text-black hover:bg-muted"
                    disabled={!hasItems}
                  >
                    <CartIcon className="mr-2 h-4 w-4" />
                    {t('checkout', { ns: 'common' })}
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  )
}

'use client'

import { memo, useEffect, useMemo, useRef, useState, useTransition } from 'react'

import LoadingDots from '@/components/loading-dots'
import { DEFAULT_OPTION } from '@/lib/constants'
import { cn } from '@/lib/utils'
import { useTranslation } from 'react-i18next'
import { CartLine } from '@pishop/headless/cart-line'
import { CartSummary } from '@pishop/headless/cart-summary'
import { MinusIcon, PlusIcon, ShoppingCartIcon, X } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

import { useCartStore } from '@/store/cart-store'
import { CartItem as CartItemType } from '@/lib/client'

import CloseCart from './close-cart'
import { useCartLineActions } from './use-cart-line-actions'
import { Dialog, DialogContent } from '../ui/dialog'

interface CartItemProps {
  item: CartItemType
  onProductClick: () => void
}

const CartItem = memo(function CartItem({ item, onProductClick }: CartItemProps) {
  const { t } = useTranslation('cart')
  const actions = useCartLineActions()
  const productUrl = `/product/${item.product.slug}`

  return (
    <CartLine.Root
      item={item}
      {...actions}
      className="flex w-full flex-col border-b border-border dark:border-dana-gray"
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
          <div className="relative h-16 w-16 overflow-hidden rounded-none border border-border bg-border dark:border-dana-gray dark:bg-dana-dark dark:hover:bg-dana-dark">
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
              <CartLine.Title className="leading-tight" />
              {item.product.name !== DEFAULT_OPTION ? (
                <CartLine.Description className="text-sm text-muted-foreground" />
              ) : null}
            </div>
          </Link>
        </div>
        <div className="flex h-16 flex-col justify-between">
          <CartLine.Price className="flex justify-end space-y-2 text-right text-sm" />
          <div className="ml-auto flex h-9 flex-row items-center rounded-full border border-border dark:border-dana-gray">
            <CartLine.QuantityStep step={-1} aria-label={t('reduceQty')} className={stepClass}>
              <MinusIcon className="h-4 w-4 dark:text-muted-foreground" />
            </CartLine.QuantityStep>
            <CartLine.Quantity className="w-6 text-center text-sm" />
            <CartLine.QuantityStep step={1} aria-label={t('increaseQty')} className={stepClass}>
              <PlusIcon className="h-4 w-4 dark:text-muted-foreground" />
            </CartLine.QuantityStep>
          </div>
        </div>
      </div>
    </CartLine.Root>
  )
})

const stepClass =
  'flex h-full min-w-[36px] max-w-[36px] flex-none items-center justify-center rounded-full p-2 transition-all duration-200 hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-60'

interface CartModalProps {
  isOpen?: boolean
  onOpenChange?: (open: boolean) => void
}

export default function CartModal({ isOpen: externalIsOpen, onOpenChange }: CartModalProps = {}) {
  const { t } = useTranslation('cart')
  const { cart, isLoading, init } = useCartStore()
  const [internalIsOpen, setInternalIsOpen] = useState(false)

  // Use external state if provided, otherwise use internal state
  const isOpen = externalIsOpen !== undefined ? externalIsOpen : internalIsOpen
  const setIsOpen = onOpenChange || setInternalIsOpen

  useEffect(() => {
    init()
  }, [init])

  const items = cart?.items || []
  const totals = cart?.totals
  const itemCount = cart?.totals.itemCount || 0
  const hasItems = items.length > 0

  // Memoize sorted items to prevent recreating array on every render
  const sortedItems = useMemo(
    () => [...items].sort((a, b) => a.product.name.localeCompare(b.product.name)),
    [items],
  )

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent
        className={cn(
          'fixed bottom-0 right-0 top-0 flex h-full w-full flex-col border-l p-6',
          'border-border bg-white text-black dark:border-dana-gray',
          'dark:bg-dana-dark dark:text-white md:w-[390px]',
          // Override Radix UI default animations for sidebar positioning
          'data-[state=open]:translate-x-0 data-[state=closed]:translate-x-full',
          'transition-transform duration-200 ease-in-out',
        )}
      >
        <div className="flex items-center justify-between">
          <p className="text-lg font-semibold">{t('title')}</p>
          <button aria-label={t('close')} onClick={() => setIsOpen(false)}>
            <CloseCart />
          </button>
        </div>

        {isLoading && !hasItems ? (
          <div className="mt-20 flex w-full flex-col items-center justify-center overflow-hidden">
            <LoadingDots className="bg-cta dark:bg-white" />
          </div>
        ) : !hasItems ? (
          <div className="mt-20 flex w-full flex-col items-center justify-center overflow-hidden">
            <ShoppingCartIcon className="h-16" />
            <p className="mt-6 text-center text-2xl font-bold">{t('empty')}</p>
          </div>
        ) : (
          <div className="flex h-full flex-col justify-between overflow-hidden p-1">
            <ul className="flex-grow overflow-auto py-4">
              {sortedItems.map((item) => (
                <CartItem key={item.id} item={item} onProductClick={() => setIsOpen(false)} />
              ))}
            </ul>
            <CartSummary.Root
              totals={totals}
              className="py-4 text-sm text-muted-foreground dark:text-muted-foreground"
            >
              <CartSummary.Line
                kind="tax"
                always
                className="mb-3 flex items-center justify-between border-b border-border pb-1 dark:border-dana-gray"
              >
                <CartSummary.Label>{t('taxes')}</CartSummary.Label>
                <CartSummary.Value className="text-right text-base text-black dark:text-white" />
              </CartSummary.Line>
              <CartSummary.Line
                kind="shipping"
                always
                className="mb-3 flex items-center justify-between border-b border-border pb-1 pt-1 dark:border-dana-gray"
              >
                <CartSummary.Label>{t('shipping')}</CartSummary.Label>
                <CartSummary.Value
                  fallback={t('shippingFallback')}
                  className="text-right text-base text-black data-[empty=true]:text-sm data-[empty=true]:text-muted-foreground dark:text-white"
                />
              </CartSummary.Line>
              <CartSummary.Line
                kind="total"
                always
                className="mb-3 flex items-center justify-between border-b border-border pb-1 pt-1 dark:border-dana-gray"
              >
                <CartSummary.Label>{t('total')}</CartSummary.Label>
                <CartSummary.Value className="text-right text-base text-black dark:text-white" />
              </CartSummary.Line>
            </CartSummary.Root>
            <CheckoutButton disabled={!hasItems} />
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

function CheckoutButton({ disabled }: { disabled: boolean }) {
  const { t } = useTranslation('cart')
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  const handleClick = () => {
    startTransition(() => {
      router.push('/checkout')
    })
  }

  return (
    <button
      className="block w-full rounded-full bg-cta p-3 text-center text-sm font-medium text-white opacity-90 hover:opacity-100 disabled:cursor-not-allowed disabled:opacity-60"
      type="button"
      onClick={handleClick}
      disabled={disabled || isPending}
    >
      {isPending ? <LoadingDots className="bg-white" /> : t('proceedToCheckout')}
    </button>
  )
}

'use client'

import { AddToCart as HeadlessAddToCart, useAddToCart } from '@pishop/headless/add-to-cart'
import { productItem, track } from '@/lib/analytics'
import { Product } from '@/lib/client'
import { useCartStore } from '@/store/cart-store'
import clsx from 'clsx'
import { PlusIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

/** Default-theme skin over the headless AddToCart primitive. */
export function AddToCart({ product }: { product: Product }) {
  const { t } = useTranslation('cart')
  const addToCart = useCartStore((s) => s.addToCart)
  const isLoading = useCartStore((s) => s.isLoading)
  const error = useCartStore((s) => s.error)
  return (
    <HeadlessAddToCart.Root
      product={product}
      addToCart={addToCart}
      isLoading={isLoading}
      error={error}
      onSuccess={(p) => {
        track({
          name: 'add_to_cart',
          params: {
            currency: p.basePrice?.currencyCode ?? 'HUF',
            value: p.basePrice?.amount ?? 0,
            items: [productItem(p)],
          },
        })
        toast.success(t('toast.added', { name: p.name }), { duration: 3000 })
      }}
      onError={() => toast.error(t('toast.addFailed'), { duration: 4000 })}
    >
      <HeadlessAddToCart.Trigger
        aria-label={t('add')}
        className={clsx(
          'relative flex w-full items-center justify-center rounded-full bg-cta p-4 tracking-wide text-white transition-opacity duration-200',
          'data-[state=idle]:hover:opacity-90',
          'data-[state=pending]:cursor-wait data-[state=pending]:opacity-70',
          'data-[state=unavailable]:cursor-not-allowed data-[state=unavailable]:opacity-60',
        )}
      >
        <AddToCartLabel />
      </HeadlessAddToCart.Trigger>
      <HeadlessAddToCart.Status className="sr-only" />
    </HeadlessAddToCart.Root>
  )
}

function AddToCartLabel() {
  const { t } = useTranslation('cart')
  const { status } = useAddToCart()
  if (status === 'unavailable') return <>{t('outOfStock')}</>
  return (
    <>
      <span className="absolute left-0 ml-4">
        <PlusIcon className="h-5" />
      </span>
      {status === 'pending' ? t('adding') : t('add')}
    </>
  )
}

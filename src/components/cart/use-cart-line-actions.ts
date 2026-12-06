'use client'

import { useCallback, useTransition } from 'react'

import { CartItem } from '@/lib/client'
import { useCartStore } from '@/store/cart-store'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

/** Default-theme binding of CartLine mutations to the cart store, with toasts. */
export function useCartLineActions() {
  const { t } = useTranslation('cart')
  const removeFromCart = useCartStore((s) => s.removeFromCart)
  const updateItemQuantity = useCartStore((s) => s.updateItemQuantity)
  const isLoading = useCartStore((s) => s.isLoading)
  const [isPending, startTransition] = useTransition()

  const onRemove = useCallback(
    (item: CartItem) => {
      startTransition(async () => {
        try {
          await removeFromCart(item.id)
          toast.success(t('toast.removed'), { duration: 2000 })
        } catch {
          toast.error(t('toast.removeFailed'), { duration: 3000 })
        }
      })
    },
    [removeFromCart, t],
  )

  const onQuantityChange = useCallback(
    (item: CartItem, quantity: number) => {
      startTransition(async () => {
        try {
          await updateItemQuantity(item.id, quantity)
          toast.success(
            quantity <= 0 ? t('toast.removed') : t('toast.quantityUpdated', { count: quantity }),
            {
              duration: 2000,
            },
          )
        } catch {
          toast.error(t('toast.quantityFailed'), { duration: 3000 })
        }
      })
    },
    [updateItemQuantity, t],
  )

  return { onRemove, onQuantityChange, pending: isPending || isLoading }
}

'use client'

import { useCartStore } from '@/store/cart-store'
import { useWishlistStore } from '@/store/wishlist-store'
import { useEffect, useRef } from 'react'

export function CartProvider({ children }: { children: React.ReactNode }) {
  const initCart = useCartStore((state) => state.init)
  const hasInitialized = useRef(false)

  useEffect(() => {
    if (!hasInitialized.current) {
      hasInitialized.current = true
      initCart()
      // The wish list lives in localStorage, so it can only be hydrated client-side.
      useWishlistStore.getState().hydrate()
    }
  }, [initCart])

  return <>{children}</>
}

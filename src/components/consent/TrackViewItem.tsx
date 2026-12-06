'use client'

import { productItem, track } from '@/lib/analytics'
import type { Product } from '@/lib/client'
import { useConsentStore } from '@/lib/consent'
import { useEffect } from 'react'

/** Fires view_item once per product, and again if consent is granted afterwards. */
export function TrackViewItem({ product }: { product: Product }) {
  const analytics = useConsentStore((s) => s.choice?.analytics === true)
  useEffect(() => {
    if (!analytics) return
    track({
      name: 'view_item',
      params: {
        currency: product.basePrice?.currencyCode ?? 'HUF',
        value: product.basePrice?.amount ?? 0,
        items: [productItem(product)],
      },
    })
  }, [analytics, product])
  return null
}

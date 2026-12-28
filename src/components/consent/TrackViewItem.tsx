'use client'

import { productToGaItem, track } from '@/lib/analytics'
import type { Product } from '@/lib/client'
import { useConsentStore } from '@/lib/consent'
import { useEffect, useRef } from 'react'

/** Fires view_item once per product, and again if consent is granted afterwards. */
export function TrackViewItem({ product }: { product: Product }) {
  const analytics = useConsentStore((s) => s.choice?.analytics === true)
  const trackedIdRef = useRef<string | null>(null)

  useEffect(() => {
    if (!analytics) {
      trackedIdRef.current = null
      return
    }
    if (trackedIdRef.current === product.id) return
    trackedIdRef.current = product.id

    track({
      name: 'view_item',
      params: {
        currency: product.basePrice?.currencyCode ?? 'HUF',
        value: product.basePrice?.amount ?? 0,
        items: [productToGaItem(product, { quantity: 1 })],
      },
    })
  }, [analytics, product])

  return null
}

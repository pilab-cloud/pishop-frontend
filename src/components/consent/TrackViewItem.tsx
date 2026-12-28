'use client'

import { productToGaItem, track } from '@/lib/analytics'
import type { Product } from '@/lib/client'
import { useEffect, useRef } from 'react'

/** Fires GA4 view_item once per product (Consent Mode v2 handles consent state). */
export function TrackViewItem({ product }: { product: Product }) {
  const trackedIdRef = useRef<string | null>(null)

  useEffect(() => {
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
  }, [product])

  return null
}

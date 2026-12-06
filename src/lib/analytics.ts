'use client'

import { hasConsent } from '@/lib/consent'

type Item = {
  item_id: string
  item_name: string
  price?: number
  quantity?: number
  item_variant?: string
}

type EcommerceEvent =
  | { name: 'view_item'; params: { currency: string; value: number; items: Item[] } }
  | { name: 'add_to_cart'; params: { currency: string; value: number; items: Item[] } }
  | { name: 'begin_checkout'; params: { currency: string; value: number; items: Item[] } }
  | {
      name: 'purchase'
      params: {
        transaction_id: string
        currency: string
        value: number
        tax?: number
        shipping?: number
        items: Item[]
      }
    }
  | { name: 'search'; params: { search_term: string } }

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void
    dataLayer?: unknown[]
  }
}

/** No-op unless the visitor consented to analytics and GA has loaded. */
export function track(event: EcommerceEvent) {
  if (typeof window === 'undefined' || !hasConsent('analytics')) return
  window.gtag?.('event', event.name, event.params)
}

export function productItem(
  product: { id: string; name: string; basePrice?: { amount: number } | null },
  quantity = 1,
  variant?: string,
): Item {
  return {
    item_id: product.id,
    item_name: product.name,
    price: product.basePrice?.amount,
    quantity,
    item_variant: variant,
  }
}

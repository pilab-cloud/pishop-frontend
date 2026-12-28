'use client'

import {
  cartItemToGaItem,
  cartToGaPayload,
  orderItemToGaItem,
  orderToPurchasePayload,
  productToGaItem,
  type GAItem,
  type ProductLike,
} from '@/lib/analytics-mappers'

export {
  cartItemToGaItem,
  cartToGaPayload,
  orderItemToGaItem,
  orderToPurchasePayload,
  productToGaItem,
  type GAItem,
}

export type AnalyticsEvent =
  | {
      name: 'page_view'
      params: {
        page_path: string
        page_location: string
        page_title: string
        locale?: string
      }
    }
  | { name: 'view_item'; params: { currency: string; value: number; items: GAItem[] } }
  | {
      name: 'view_item_list'
      params: { item_list_id: string; item_list_name: string; items: GAItem[] }
    }
  | {
      name: 'select_item'
      params: { item_list_id?: string; item_list_name?: string; items: GAItem[] }
    }
  | { name: 'add_to_cart'; params: { currency: string; value: number; items: GAItem[] } }
  | { name: 'remove_from_cart'; params: { currency: string; value: number; items: GAItem[] } }
  | { name: 'view_cart'; params: { currency: string; value: number; items: GAItem[] } }
  | { name: 'add_to_wishlist'; params: { currency: string; value: number; items: GAItem[] } }
  | {
      name: 'remove_from_wishlist'
      params: { currency: string; value: number; items: GAItem[] }
    }
  | {
      name: 'begin_checkout'
      params: { currency: string; value: number; coupon?: string; items: GAItem[] }
    }
  | {
      name: 'add_shipping_info'
      params: {
        currency: string
        value: number
        coupon?: string
        shipping_tier: string
        items: GAItem[]
      }
    }
  | {
      name: 'add_payment_info'
      params: {
        currency: string
        value: number
        coupon?: string
        payment_type: string
        items: GAItem[]
      }
    }
  | {
      name: 'purchase'
      params: {
        transaction_id: string
        currency: string
        value: number
        tax?: number
        shipping?: number
        coupon?: string
        items: GAItem[]
      }
    }
  | {
      name: 'search'
      params: { search_term: string; category?: string; results_count?: number }
    }
  | {
      name: 'filter_catalog'
      params: { filter_type: string; filter_value: string; list_id: string }
    }
  | {
      name: 'sort_catalog'
      params: { sort_by: string; list_id: string }
    }
  | {
      name: 'view_promotion'
      params: {
        promotion_id: string
        promotion_name: string
        creative_slot?: string
        items?: GAItem[]
      }
    }
  | {
      name: 'select_promotion'
      params: {
        promotion_id: string
        promotion_name: string
        creative_slot?: string
        items?: GAItem[]
      }
    }
  | { name: 'login'; params: { method: string } }
  | { name: 'sign_up'; params: { method: string } }
  | { name: 'generate_lead'; params: { lead_type: string; form_location?: string } }
  | { name: 'select_content'; params: { content_type: string; content_id: string } }
  | {
      name: 'apply_coupon'
      params: { coupon: string; success: boolean; location: 'cart' | 'checkout' }
    }

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void
    dataLayer?: unknown[]
  }
}

const MAX_PENDING_EVENTS = 50
const pendingEvents: AnalyticsEvent[] = []
let analyticsEnabled = true

/** Enables or disables queuing when GA measurement ID is absent. */
export function setAnalyticsEnabled(enabled: boolean) {
  analyticsEnabled = enabled
  if (!enabled) pendingEvents.length = 0
}

/**
 * Emits a GA4 event via window.gtag (Consent Mode v2 handles cookieless vs
 * full tracking based on consent state). Queues early events until gtag loads.
 */
export function track(event: AnalyticsEvent) {
  if (typeof window === 'undefined' || !analyticsEnabled) return
  if (typeof window.gtag === 'function') {
    window.gtag('event', event.name, event.params)
    return
  }
  if (pendingEvents.length < MAX_PENDING_EVENTS) {
    pendingEvents.push(event)
  }
}

/** Sets non-PII GA4 user properties when gtag is ready. */
export function setUserProperties(properties: Record<string, string | number | boolean | undefined>) {
  if (typeof window === 'undefined' || !analyticsEnabled) return
  if (typeof window.gtag !== 'function') return
  const cleaned: Record<string, string | number | boolean> = {}
  for (const [key, value] of Object.entries(properties)) {
    if (value !== undefined) cleaned[key] = value
  }
  if (Object.keys(cleaned).length > 0) {
    window.gtag('set', 'user_properties', cleaned)
  }
}

/** Flushes queued events once window.gtag has been initialized. */
export function flushPendingEvents(): boolean {
  if (typeof window === 'undefined' || !analyticsEnabled) return false
  if (typeof window.gtag !== 'function') return false
  while (pendingEvents.length > 0) {
    const next = pendingEvents.shift()
    if (next) {
      window.gtag('event', next.name, next.params)
    }
  }
  return true
}

/** Clears queued events. */
export function clearPendingEvents() {
  pendingEvents.length = 0
}

/** Convenience alias preserving backwards compatibility. */
export function productItem(product: ProductLike, quantity = 1, variant?: string): GAItem {
  return productToGaItem(product, { quantity, variant })
}

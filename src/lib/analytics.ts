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
  | {
      name: 'view_product_image'
      params: {
        item_id: string
        item_name?: string
        image_index: number
        image_count: number
        interaction_type: 'arrow' | 'thumbnail'
      }
    }
  | {
      name: 'view_product_tab'
      params: {
        item_id: string
        item_name?: string
        tab_name: string
      }
    }
  | {
      name: 'share'
      params: {
        method: string
        content_type: string
        item_id: string
      }
    }
  | {
      name: 'view_out_of_stock'
      params: {
        item_id: string
        item_name: string
        item_category?: string
        currency: string
        value: number
      }
    }
  | {
      name: 'buy_now'
      params: {
        currency: string
        value: number
        items: GAItem[]
      }
    }
  | {
      name: 'select_variant'
      params: {
        item_id: string
        option_name: string
        option_value: string
      }
    }
  | {
      name: 'checkout_error'
      params: {
        checkout_step: string
        error_type: string
      }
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
 * Synchronously pushes a GA4 Consent Mode v2 update into gtag/dataLayer so
 * subsequent events in the same tick immediately inherit the new consent state.
 */
export function syncGtagConsent(choice: { analytics: boolean; marketing: boolean } | null) {
  if (typeof window === 'undefined' || !choice) return
  if (typeof window.gtag !== 'function') return
  const analyticsState = choice.analytics ? 'granted' : 'denied'
  const adState = choice.marketing ? 'granted' : 'denied'
  window.gtag('consent', 'update', {
    analytics_storage: analyticsState,
    ad_storage: adState,
    ad_user_data: adState,
    ad_personalization: adState,
  })
}

function sendEvent(event: AnalyticsEvent) {
  if (typeof window === 'undefined' || typeof window.gtag !== 'function') return
  window.gtag('event', event.name, {
    ...event.params,
    transport_type: 'beacon',
  })
}

/**
 * Emits a GA4 event via window.gtag (Consent Mode v2 handles cookieless vs
 * full tracking based on consent state). Queues early events until gtag loads.
 */
export function track(event: AnalyticsEvent) {
  if (typeof window === 'undefined' || !analyticsEnabled) return
  if (typeof window.gtag === 'function') {
    sendEvent(event)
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
      sendEvent(next)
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

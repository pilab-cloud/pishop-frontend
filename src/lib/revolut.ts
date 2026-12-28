export type RevolutMode = 'sandbox' | 'prod'

export type CheckoutPaymentMethodChoice = 'CREDIT_CARD' | 'REVOLUT_PAY'

export function normalizeRevolutMode(raw?: string | null): RevolutMode {
  const value = (raw ?? '').trim().toLowerCase()
  if (value === 'prod' || value === 'production' || value === 'live') {
    return 'prod'
  }
  return 'sandbox'
}

/**
 * Converts a PiShop Money amount into Revolut Merchant API / @revolut/checkout
 * integer minor units. PiShop stores HUF/ISK/UGX as whole units, while Revolut
 * expects ISO-4217 minor units (exponent 2 -> amount * 100).
 */
export function toRevolutMinorAmount(amount: number, currencyCode?: string | null): number {
  const currency = (currencyCode ?? 'HUF').trim().toUpperCase()
  if (currency === 'HUF' || currency === 'ISK' || currency === 'UGX') {
    return Math.round(amount * 100)
  }
  return Math.round(amount)
}

export function buildRevolutMobileRedirectUrls(
  returnBaseUrl: string | undefined,
  checkoutSessionId: string | null | undefined,
): { success: string; failure: string; cancel: string } | undefined {
  if (!returnBaseUrl || !checkoutSessionId) return undefined
  try {
    const makeUrl = (status: 'success' | 'failure' | 'cancel') => {
      const url = new URL(returnBaseUrl)
      url.searchParams.set('complete_checkout', checkoutSessionId)
      url.searchParams.set('revolut_status', status)
      return url.toString()
    }
    return {
      success: makeUrl('success'),
      failure: makeUrl('failure'),
      cancel: makeUrl('cancel'),
    }
  } catch {
    return undefined
  }
}

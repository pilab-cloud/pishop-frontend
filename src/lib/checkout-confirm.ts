export const PENDING_CHECKOUT_REDIRECT_KEY = 'pishop:pending_checkout_redirect'

interface PendingCheckoutRedirect {
  checkoutSessionId: string
  stripeSessionId?: string
}

export function buildStripeConfirmOptions({
  sessionEmail,
  customerEmail,
}: {
  sessionEmail?: string | null
  customerEmail?: string | null
}): { redirect: 'if_required'; email?: string } {
  const options: { redirect: 'if_required'; email?: string } = {
    redirect: 'if_required',
  }

  const hasSessionEmail = Boolean(sessionEmail?.trim())
  const trimmedCustomerEmail = customerEmail?.trim()
  if (!hasSessionEmail && trimmedCustomerEmail) {
    options.email = trimmedCustomerEmail
  }

  return options
}

export function buildCheckoutReturnBaseUrl(
  locationLike?: { origin?: string; pathname?: string } | null,
): string | undefined {
  const origin = locationLike?.origin?.trim()
  const pathname = locationLike?.pathname?.trim()
  if (!origin || !pathname) return undefined
  if (!origin.startsWith('http://') && !origin.startsWith('https://')) {
    return undefined
  }
  return `${origin}${pathname}`
}

export function savePendingCheckoutRedirect(
  storage: Pick<Storage, 'setItem'> | null | undefined,
  record: PendingCheckoutRedirect,
): void {
  if (!storage || !record.checkoutSessionId) return
  try {
    storage.setItem(PENDING_CHECKOUT_REDIRECT_KEY, JSON.stringify(record))
  } catch {
    // Ignore storage quota or privacy-mode errors.
  }
}

export function clearPendingCheckoutRedirect(
  storage: Pick<Storage, 'removeItem'> | null | undefined,
): void {
  if (!storage) return
  try {
    storage.removeItem(PENDING_CHECKOUT_REDIRECT_KEY)
  } catch {
    // Ignore storage access errors.
  }
}

export function resolveRedirectCheckoutId(
  searchParams: Pick<URLSearchParams, 'get'>,
  storage: Pick<Storage, 'getItem'> | null | undefined,
): string | null {
  const completeCheckoutId = searchParams.get('complete_checkout')?.trim()
  if (completeCheckoutId) {
    return completeCheckoutId
  }

  const stripeSessionId = searchParams.get('stripe_session_id')?.trim()
  if (!stripeSessionId || !storage) {
    return null
  }

  try {
    const raw = storage.getItem(PENDING_CHECKOUT_REDIRECT_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<PendingCheckoutRedirect> | null
    if (!parsed || typeof parsed.checkoutSessionId !== 'string') return null
    const checkoutSessionId = parsed.checkoutSessionId.trim()
    if (!checkoutSessionId) return null
    if (
      parsed.stripeSessionId !== undefined &&
      parsed.stripeSessionId !== '' &&
      parsed.stripeSessionId !== stripeSessionId
    ) {
      return null
    }
    return checkoutSessionId
  } catch {
    return null
  }
}

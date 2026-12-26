import { loadStripe, type Stripe } from '@stripe/stripe-js'

const stripePromises = new Map<string, Promise<Stripe | null>>()

function normalizePublishableKey(key?: string): string {
  const trimmed = (key ?? '').trim()
  if (!trimmed || trimmed.includes('replace_me')) return ''
  return trimmed
}

export function getStripe(publishableKey?: string): Promise<Stripe | null> {
  const effectiveKey =
    normalizePublishableKey(publishableKey) ||
    normalizePublishableKey(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY)
  if (!effectiveKey) return Promise.resolve(null)

  const cached = stripePromises.get(effectiveKey)
  if (cached) return cached

  const promise = loadStripe(effectiveKey)
  stripePromises.set(effectiveKey, promise)
  return promise
}

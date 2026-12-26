import { Suspense } from 'react'
import { CheckoutContent } from './CheckoutContent'
import { CheckoutLoading } from './CheckoutLoading'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export default function CheckoutPage() {
  const rawKey =
    process.env.STRIPE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || ''
  const stripePublishableKey = rawKey.includes('replace_me') ? '' : rawKey.trim()

  return (
    <Suspense fallback={<CheckoutLoading />}>
      <CheckoutContent stripePublishableKey={stripePublishableKey} />
    </Suspense>
  )
}

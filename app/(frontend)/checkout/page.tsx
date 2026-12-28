import { Suspense } from 'react'
import { normalizeRevolutMode } from '@/lib/revolut'
import { CheckoutContent } from './CheckoutContent'
import { CheckoutLoading } from './CheckoutLoading'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export default function CheckoutPage() {
  const rawKey =
    process.env.STRIPE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || ''
  const stripePublishableKey = rawKey.includes('replace_me') ? '' : rawKey.trim()

  const rawRevolutKey =
    process.env.REVOLUT_PUBLIC_KEY || process.env.NEXT_PUBLIC_REVOLUT_PUBLIC_KEY || ''
  const revolutPublicKey = rawRevolutKey.includes('replace_me') ? '' : rawRevolutKey.trim()
  const revolutMode = normalizeRevolutMode(
    process.env.REVOLUT_ENV || process.env.NEXT_PUBLIC_REVOLUT_ENV,
  )

  return (
    <Suspense fallback={<CheckoutLoading />}>
      <CheckoutContent
        stripePublishableKey={stripePublishableKey}
        revolutPublicKey={revolutPublicKey}
        revolutMode={revolutMode}
      />
    </Suspense>
  )
}

'use client'

import { Button } from '@/components/ui/button'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { FancyTitle } from '@/components/fancy-title'
import { getStripe } from '@/lib/stripe'
import { CheckoutElementsProvider, PaymentElement, useCheckout } from '@stripe/react-stripe-js/checkout'
import { CheckCircle, Loader2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

interface CheckoutPaymentFormProps {
  clientSecret: string | null
  checkoutSessionId?: string | null
  stripePublishableKey?: string
  loadingSession?: boolean
  zeroTotal?: boolean
  paymentProcessing: boolean
  onBack: () => void
  onPlaceOrder: () => void | Promise<void>
}

function ComingSoonOption({
  label,
  description,
  badge,
}: {
  label: string
  description: string
  badge: string
}) {
  return (
    <label className="flex items-center space-x-3 p-4 border opacity-60 cursor-not-allowed">
      <RadioGroup disabled className="contents">
        <RadioGroupItem value={label} disabled />
      </RadioGroup>
      <div className="flex-1">
        <div className="font-medium flex items-center gap-2">
          {label}
          <span className="text-xs font-normal px-1.5 py-0.5 bg-muted text-muted-foreground">
            Coming soon
          </span>
        </div>
        <div className="text-sm text-muted-foreground">{description}</div>
      </div>
      <div className="w-8 h-8 rounded-full flex items-center justify-center bg-muted text-muted-foreground font-bold text-sm">
        {badge}
      </div>
    </label>
  )
}

function StripeCardSection({
  checkoutSessionId,
  paymentProcessing,
  onBack,
  onPlaceOrder,
}: Pick<
  CheckoutPaymentFormProps,
  'checkoutSessionId' | 'paymentProcessing' | 'onBack' | 'onPlaceOrder'
>) {
  const { t } = useTranslation('checkout')
  const checkoutState = useCheckout()
  const [elementReady, setElementReady] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)
  const [stripeError, setStripeError] = useState<string | null>(null)

  const submitting = confirming || paymentProcessing
  const checkoutReady = checkoutState.type === 'success' && elementReady && !loadError
  const displayError =
    stripeError || loadError || (checkoutState.type === 'error' ? checkoutState.error.message : null)

  const handleSubmit = async () => {
    if (checkoutState.type !== 'success') return
    const { checkout } = checkoutState

    setStripeError(null)
    setConfirming(true)
    try {
      const returnUrl =
        typeof window !== 'undefined'
          ? checkoutSessionId
            ? `${window.location.origin}${window.location.pathname}?complete_checkout=${encodeURIComponent(checkoutSessionId)}`
            : `${window.location.origin}${window.location.pathname}`
          : undefined

      const result = await checkout.confirm({
        redirect: 'if_required',
        ...(returnUrl ? { returnUrl } : {}),
      })

      if (result.type === 'error') {
        setStripeError(result.error.message || t('errors.paymentFailed'))
        return
      }

      await onPlaceOrder()
    } finally {
      setConfirming(false)
    }
  }

  return (
    <div className="space-y-4">
      <PaymentElement
        onReady={() => setElementReady(true)}
        onLoadError={(e) => setLoadError(e.error?.message || t('errors.paymentFailed'))}
      />
      {displayError && <p className="text-sm text-destructive">{displayError}</p>}
      <div className="flex justify-between pt-4">
        <Button variant="outline" onClick={onBack} size="lg" disabled={submitting}>
          {t('payment.backToShipping')}
        </Button>
        <Button
          onClick={handleSubmit}
          disabled={!checkoutReady || submitting}
          size="lg"
          className="min-w-[160px]"
        >
          {submitting ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              {t('payment.processing')}
            </>
          ) : (
            <>
              {t('payment.complete')}
              <CheckCircle className="w-4 h-4 ml-2" />
            </>
          )}
        </Button>
      </div>
    </div>
  )
}

export const CheckoutPaymentForm = ({
  clientSecret,
  checkoutSessionId,
  stripePublishableKey,
  loadingSession = false,
  zeroTotal = false,
  paymentProcessing,
  onBack,
  onPlaceOrder,
}: CheckoutPaymentFormProps) => {
  const { t } = useTranslation('checkout')
  const stripePromise = useMemo(
    () => (stripePublishableKey ? getStripe(stripePublishableKey) : null),
    [stripePublishableKey],
  )
  const checkoutOptions = useMemo(
    () => (clientSecret ? { clientSecret } : null),
    [clientSecret],
  )
  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <h3 className="text-lg font-semibold">
          <FancyTitle label={t('payment.method')} />
        </h3>
        <div className="grid grid-cols-1 gap-3">
          <div className="p-4 border bg-muted/30">
            <div className="flex items-center space-x-3 mb-4">
              <RadioGroup value="card" className="contents">
                <RadioGroupItem value="card" aria-label={t('payment.card')} />
              </RadioGroup>
              <div className="flex-1">
                <div className="font-medium">{t('payment.card')}</div>
                <div className="text-sm text-muted-foreground">{t('payment.cardDescription')}</div>
              </div>
            </div>

            {zeroTotal ? (
              <div className="space-y-4">
                <div className="rounded-none border border-success/20 bg-success/10 p-4">
                  <p className="font-medium text-success">{t('payment.noPaymentRequired')}</p>
                  <p className="text-sm text-success/80 mt-1">
                    {t('payment.coveredByGiftCard')}
                  </p>
                </div>
                <div className="flex justify-between pt-2">
                  <Button variant="outline" onClick={onBack} size="lg" disabled={paymentProcessing}>
                    {t('payment.backToShipping')}
                  </Button>
                  <Button
                    onClick={() => void onPlaceOrder()}
                    disabled={paymentProcessing}
                    size="lg"
                    className="min-w-[160px]"
                  >
                    {paymentProcessing ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        {t('payment.processing')}
                      </>
                    ) : (
                      <>
                        {t('payment.complete')}
                        <CheckCircle className="w-4 h-4 ml-2" />
                      </>
                    )}
                  </Button>
                </div>
              </div>
            ) : loadingSession ? (
              <div className="space-y-4">
                <div className="flex items-center justify-center py-8 text-muted-foreground">
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  {t('payment.preparing')}
                </div>
                <div className="flex justify-start">
                  <Button variant="outline" onClick={onBack} size="lg">
                    {t('payment.backToShipping')}
                  </Button>
                </div>
              </div>
            ) : !stripePublishableKey || !clientSecret ? (
              <div className="space-y-4">
                <div className="rounded-none border border-destructive/30 bg-destructive/10 p-4">
                  <p className="text-sm text-destructive">{t('payment.stripeNotConfigured')}</p>
                </div>
                <div className="flex justify-start">
                  <Button variant="outline" onClick={onBack} size="lg">
                    {t('payment.backToShipping')}
                  </Button>
                </div>
              </div>
            ) : (
              <CheckoutElementsProvider
                key={clientSecret}
                stripe={stripePromise}
                options={checkoutOptions!}
              >
                <StripeCardSection
                  checkoutSessionId={checkoutSessionId}
                  paymentProcessing={paymentProcessing}
                  onBack={onBack}
                  onPlaceOrder={onPlaceOrder}
                />
              </CheckoutElementsProvider>
            )}
          </div>

          <ComingSoonOption
            label="Revolut Pay"
            description={t('payment.revolutDescription')}
            badge="R"
          />
          <ComingSoonOption label="PayPal" description={t('payment.paypalDescription')} badge="P" />
        </div>
      </div>
    </div>
  )
}

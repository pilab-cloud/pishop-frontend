'use client'

import { Button } from '@/components/ui/button'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { FancyTitle } from '@/components/fancy-title'
import {
  buildStripeConfirmOptions,
  clearPendingCheckoutRedirect,
  savePendingCheckoutRedirect,
} from '@/lib/checkout-confirm'
import { STRIPE_CHECKOUT_APPEARANCE, getStripe } from '@/lib/stripe'
import {
  CheckoutElementsProvider,
  PaymentElement,
  useCheckout,
} from '@stripe/react-stripe-js/checkout'
import { ArrowLeft, CheckCircle, Loader2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

interface CheckoutPaymentFormProps {
  clientSecret: string | null
  checkoutSessionId?: string | null
  customerEmail?: string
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
  comingSoonLabel,
}: {
  label: string
  description: string
  badge: string
  comingSoonLabel: string
}) {
  return (
    <label className="flex items-center gap-3 p-3 border border-border/70 opacity-60 cursor-not-allowed">
      <RadioGroup disabled className="contents">
        <RadioGroupItem value={label} disabled />
      </RadioGroup>
      <div className="flex-1 min-w-0">
        <div className="font-medium text-sm flex flex-wrap items-center gap-2">
          <span>{label}</span>
          <span className="text-xs font-normal px-1.5 py-0.5 bg-muted text-muted-foreground">
            {comingSoonLabel}
          </span>
        </div>
        <div className="text-xs sm:text-sm text-muted-foreground">{description}</div>
      </div>
      <div className="size-8 shrink-0 rounded-full flex items-center justify-center bg-muted text-muted-foreground font-bold text-sm">
        {badge}
      </div>
    </label>
  )
}

function StripeCardSection({
  checkoutSessionId,
  customerEmail,
  paymentProcessing,
  onBack,
  onPlaceOrder,
}: Pick<
  CheckoutPaymentFormProps,
  'checkoutSessionId' | 'customerEmail' | 'paymentProcessing' | 'onBack' | 'onPlaceOrder'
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
    stripeError ||
    loadError ||
    (checkoutState.type === 'error' ? checkoutState.error.message : null)

  const handleSubmit = async () => {
    if (checkoutState.type !== 'success') return
    const { checkout } = checkoutState

    setStripeError(null)
    setConfirming(true)
    const storage = typeof window !== 'undefined' ? window.sessionStorage : null
    try {
      if (checkoutSessionId) {
        savePendingCheckoutRedirect(storage, {
          checkoutSessionId,
          stripeSessionId: checkout.id,
        })
      }

      const result = await checkout.confirm(
        buildStripeConfirmOptions({
          sessionEmail: checkout.email,
          customerEmail,
        }),
      )

      if (result.type === 'error') {
        clearPendingCheckoutRedirect(storage)
        setStripeError(result.error.message || t('errors.paymentFailed'))
        return
      }

      clearPendingCheckoutRedirect(storage)
      await onPlaceOrder()
    } catch (err) {
      clearPendingCheckoutRedirect(storage)
      console.error('Error confirming Stripe checkout session:', err)
      setStripeError(err instanceof Error ? err.message : t('errors.paymentFailed'))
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
      <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 pt-4">
        <Button
          type="button"
          variant="outline"
          onClick={onBack}
          disabled={submitting}
          className="w-full sm:w-auto h-11 px-5 whitespace-normal text-center"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          <span>{t('payment.backToShipping')}</span>
        </Button>
        <Button
          type="button"
          onClick={handleSubmit}
          disabled={!checkoutReady || submitting}
          className="w-full sm:w-auto h-11 px-6 whitespace-normal text-center"
        >
          {submitting ? (
            <>
              <Loader2 className="w-4 h-4 shrink-0 animate-spin" />
              <span>{t('payment.processing')}</span>
            </>
          ) : (
            <>
              <span>{t('payment.complete')}</span>
              <CheckCircle className="w-4 h-4 shrink-0" />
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
  customerEmail,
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
    () =>
      clientSecret
        ? {
            clientSecret,
            elementsOptions: {
              appearance: STRIPE_CHECKOUT_APPEARANCE,
            },
          }
        : null,
    [clientSecret],
  )

  return (
    <div className="space-y-5">
      <div className="space-y-4">
        <h3 className="text-base sm:text-lg font-heading font-bold">
          <FancyTitle label={t('payment.method')} className="whitespace-normal" />
        </h3>

        <div className="space-y-4">
          <div className="flex items-start gap-3 pb-3 mb-4 border-b border-border">
            <RadioGroup value="card" className="contents">
              <RadioGroupItem value="card" aria-label={t('payment.card')} className="mt-0.5" />
            </RadioGroup>
            <div className="flex-1 min-w-0">
              <div className="font-medium text-sm text-foreground">{t('payment.card')}</div>
              <div className="text-xs sm:text-sm text-muted-foreground">
                {t('payment.cardDescription')}
              </div>
            </div>
          </div>

          {zeroTotal ? (
            <div className="space-y-4">
              <div className="rounded-none border border-success/20 bg-success/10 p-3 sm:p-4">
                <p className="font-medium text-success">{t('payment.noPaymentRequired')}</p>
                <p className="text-sm text-success/80 mt-1">{t('payment.coveredByGiftCard')}</p>
              </div>
              <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={onBack}
                  disabled={paymentProcessing}
                  className="w-full sm:w-auto h-11 px-5 whitespace-normal text-center"
                >
                  <ArrowLeft className="w-4 h-4 shrink-0" />
                  <span>{t('payment.backToShipping')}</span>
                </Button>
                <Button
                  type="button"
                  onClick={() => void onPlaceOrder()}
                  disabled={paymentProcessing}
                  className="w-full sm:w-auto h-11 px-6 whitespace-normal text-center"
                >
                  {paymentProcessing ? (
                    <>
                      <Loader2 className="w-4 h-4 shrink-0 animate-spin" />
                      <span>{t('payment.processing')}</span>
                    </>
                  ) : (
                    <>
                      <span>{t('payment.complete')}</span>
                      <CheckCircle className="w-4 h-4 shrink-0" />
                    </>
                  )}
                </Button>
              </div>
            </div>
          ) : loadingSession ? (
            <div className="space-y-4">
              <div className="flex items-center justify-center py-8 text-muted-foreground text-sm">
                <Loader2 className="w-4 h-4 mr-2 animate-spin shrink-0" />
                <span>{t('payment.preparing')}</span>
              </div>
              <div className="flex justify-start">
                <Button
                  type="button"
                  variant="outline"
                  onClick={onBack}
                  className="w-full sm:w-auto h-11 px-5 whitespace-normal text-center"
                >
                  <ArrowLeft className="w-4 h-4 shrink-0" />
                  <span>{t('payment.backToShipping')}</span>
                </Button>
              </div>
            </div>
          ) : !stripePublishableKey || !clientSecret ? (
            <div className="space-y-4">
              <div className="rounded-none border border-destructive/30 bg-destructive/10 p-3 sm:p-4">
                <p className="text-sm text-destructive">{t('payment.stripeNotConfigured')}</p>
              </div>
              <div className="flex justify-start">
                <Button
                  type="button"
                  variant="outline"
                  onClick={onBack}
                  className="w-full sm:w-auto h-11 px-5 whitespace-normal text-center"
                >
                  <ArrowLeft className="w-4 h-4 shrink-0" />
                  <span>{t('payment.backToShipping')}</span>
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
                customerEmail={customerEmail}
                paymentProcessing={paymentProcessing}
                onBack={onBack}
                onPlaceOrder={onPlaceOrder}
              />
            </CheckoutElementsProvider>
          )}
        </div>

        <div className="grid grid-cols-1 gap-2.5 pt-2">
          <ComingSoonOption
            label="Revolut Pay"
            description={t('payment.revolutDescription')}
            badge="R"
            comingSoonLabel={t('payment.comingSoon')}
          />
          <ComingSoonOption
            label="PayPal"
            description={t('payment.paypalDescription')}
            badge="P"
            comingSoonLabel={t('payment.comingSoon')}
          />
        </div>
      </div>
    </div>
  )
}

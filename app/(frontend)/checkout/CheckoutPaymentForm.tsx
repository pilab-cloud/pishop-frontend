'use client'

import { Button } from '@/components/ui/button'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { FancyTitle } from '@/components/fancy-title'
import {
  buildStripeConfirmOptions,
  clearPendingCheckoutRedirect,
  savePendingCheckoutRedirect,
} from '@/lib/checkout-confirm'
import type { CheckoutPaymentMethodChoice, RevolutMode } from '@/lib/revolut'
import { STRIPE_CHECKOUT_APPEARANCE, getStripe } from '@/lib/stripe'
import {
  CheckoutElementsProvider,
  PaymentElement,
  useCheckout,
} from '@stripe/react-stripe-js/checkout'
import { ArrowLeft, CheckCircle, Loader2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { RevolutPaySection } from './RevolutPaySection'

interface CheckoutPaymentFormProps {
  clientSecret: string | null
  checkoutSessionId?: string | null
  selectedPaymentMethod: CheckoutPaymentMethodChoice
  onSelectPaymentMethod: (method: CheckoutPaymentMethodChoice) => void
  customerEmail?: string
  customerName?: string
  totalAmount?: number
  currencyCode?: string
  stripePublishableKey?: string
  revolutPublicKey?: string
  revolutMode?: RevolutMode
  loadingSession?: boolean
  zeroTotal?: boolean
  paymentProcessing: boolean
  onBack: () => void
  onPaymentInitiated?: (method: CheckoutPaymentMethodChoice | 'GIFT_CARD') => void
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
  onPaymentInitiated,
  onPlaceOrder,
}: Pick<
  CheckoutPaymentFormProps,
  | 'checkoutSessionId'
  | 'customerEmail'
  | 'paymentProcessing'
  | 'onBack'
  | 'onPaymentInitiated'
  | 'onPlaceOrder'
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
    onPaymentInitiated?.('CREDIT_CARD')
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
  selectedPaymentMethod,
  onSelectPaymentMethod,
  customerEmail,
  customerName,
  totalAmount = 0,
  currencyCode = 'HUF',
  stripePublishableKey,
  revolutPublicKey,
  revolutMode = 'sandbox',
  loadingSession = false,
  zeroTotal = false,
  paymentProcessing,
  onBack,
  onPaymentInitiated,
  onPlaceOrder,
}: CheckoutPaymentFormProps) => {
  const { t } = useTranslation('checkout')
  const stripePromise = useMemo(
    () => (stripePublishableKey ? getStripe(stripePublishableKey) : null),
    [stripePublishableKey],
  )
  const checkoutOptions = useMemo(
    () =>
      selectedPaymentMethod === 'CREDIT_CARD' && clientSecret
        ? {
            clientSecret,
            elementsOptions: {
              appearance: STRIPE_CHECKOUT_APPEARANCE,
            },
          }
        : null,
    [selectedPaymentMethod, clientSecret],
  )

  const handleMethodChange = (value: string) => {
    if (paymentProcessing || loadingSession) return
    if (value === 'CREDIT_CARD' || value === 'REVOLUT_PAY') {
      onSelectPaymentMethod(value)
    }
  }

  return (
    <div className="space-y-5">
      <div className="space-y-4">
        <h3 className="text-base sm:text-lg font-heading font-bold">
          <FancyTitle label={t('payment.method')} className="whitespace-normal" />
        </h3>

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
                onClick={() => {
                  onPaymentInitiated?.('GIFT_CARD')
                  void onPlaceOrder()
                }}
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
        ) : (
          <RadioGroup
            value={selectedPaymentMethod}
            onValueChange={handleMethodChange}
            className="space-y-3"
          >
            {/* Stripe Credit / Debit Card */}
            <div
              className={`border p-4 transition-colors ${
                selectedPaymentMethod === 'CREDIT_CARD'
                  ? 'border-foreground bg-background'
                  : 'border-border'
              }`}
            >
              <label className="flex items-start gap-3 cursor-pointer">
                <RadioGroupItem
                  value="CREDIT_CARD"
                  aria-label={t('payment.card')}
                  className="mt-0.5"
                  disabled={paymentProcessing || loadingSession}
                />
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-sm text-foreground">{t('payment.card')}</div>
                  <div className="text-xs sm:text-sm text-muted-foreground">
                    {t('payment.cardDescription')}
                  </div>
                </div>
              </label>

              {selectedPaymentMethod === 'CREDIT_CARD' && (
                <div className="mt-4 pt-4 border-t border-border">
                  {loadingSession ? (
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
                  ) : !stripePublishableKey || !clientSecret || !checkoutOptions ? (
                    <div className="space-y-4">
                      <div className="rounded-none border border-destructive/30 bg-destructive/10 p-3 sm:p-4">
                        <p className="text-sm text-destructive">
                          {t('payment.stripeNotConfigured')}
                        </p>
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
                      options={checkoutOptions}
                    >
                      <StripeCardSection
                        checkoutSessionId={checkoutSessionId}
                        customerEmail={customerEmail}
                        paymentProcessing={paymentProcessing}
                        onBack={onBack}
                        onPaymentInitiated={onPaymentInitiated}
                        onPlaceOrder={onPlaceOrder}
                      />
                    </CheckoutElementsProvider>
                  )}
                </div>
              )}
            </div>

            {/* Revolut Pay */}
            <div
              className={`border p-4 transition-colors ${
                selectedPaymentMethod === 'REVOLUT_PAY'
                  ? 'border-foreground bg-background'
                  : 'border-border'
              }`}
            >
              <label className="flex items-center gap-3 cursor-pointer">
                <RadioGroupItem
                  value="REVOLUT_PAY"
                  aria-label="Revolut Pay"
                  disabled={paymentProcessing || loadingSession}
                />
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-sm text-foreground flex flex-wrap items-center gap-2">
                    <span>Revolut Pay</span>
                    {revolutMode === 'sandbox' && (
                      <span className="text-xs font-normal px-1.5 py-0.5 bg-muted text-muted-foreground">
                        {t('payment.revolutSandboxBadge')}
                      </span>
                    )}
                  </div>
                  <div className="text-xs sm:text-sm text-muted-foreground">
                    {t('payment.revolutDescription')}
                  </div>
                </div>
                <div className="size-8 shrink-0 rounded-full flex items-center justify-center bg-dana-dark text-dana-on-dark font-bold text-sm">
                  R
                </div>
              </label>

              {selectedPaymentMethod === 'REVOLUT_PAY' && (
                <div className="mt-4 pt-4 border-t border-border">
                  {loadingSession ? (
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
                  ) : !revolutPublicKey || !clientSecret ? (
                    <div className="space-y-4">
                      <div className="rounded-none border border-destructive/30 bg-destructive/10 p-3 sm:p-4">
                        <p className="text-sm text-destructive">
                          {t('payment.revolutNotConfigured')}
                        </p>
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
                    <RevolutPaySection
                      key={clientSecret}
                      clientSecret={clientSecret}
                      checkoutSessionId={checkoutSessionId}
                      revolutPublicKey={revolutPublicKey}
                      revolutMode={revolutMode}
                      totalAmount={totalAmount}
                      currencyCode={currencyCode}
                      customerEmail={customerEmail}
                      customerName={customerName}
                      paymentProcessing={paymentProcessing}
                      onBack={onBack}
                      onPaymentInitiated={onPaymentInitiated}
                      onPlaceOrder={onPlaceOrder}
                    />
                  )}
                </div>
              )}
            </div>
          </RadioGroup>
        )}

        <div className="grid grid-cols-1 gap-2.5 pt-2">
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

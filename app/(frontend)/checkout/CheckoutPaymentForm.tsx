'use client'

import { Button } from '@/components/ui/button'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { FancyTitle } from '@/components/fancy-title'
import { getStripe } from '@/lib/stripe'
import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js'
import { CheckCircle, Loader2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

interface CheckoutPaymentFormProps {
  clientSecret: string | null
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
  paymentProcessing,
  onBack,
  onPlaceOrder,
}: Pick<CheckoutPaymentFormProps, 'paymentProcessing' | 'onBack' | 'onPlaceOrder'>) {
  const { t } = useTranslation('checkout')
  const stripe = useStripe()
  const elements = useElements()
  const [confirming, setConfirming] = useState(false)
  const [stripeError, setStripeError] = useState<string | null>(null)

  const submitting = confirming || paymentProcessing

  const handleSubmit = async () => {
    if (!stripe || !elements) return

    setStripeError(null)
    setConfirming(true)
    try {
      const { error } = await stripe.confirmPayment({
        elements,
        redirect: 'if_required',
      })

      if (error) {
        setStripeError(error.message || t('errors.paymentFailed'))
        return
      }

      await onPlaceOrder()
    } finally {
      setConfirming(false)
    }
  }

  return (
    <div className="space-y-4">
      <PaymentElement />
      {stripeError && <p className="text-sm text-destructive">{stripeError}</p>}
      <div className="flex justify-between pt-4">
        <Button variant="outline" onClick={onBack} size="lg" disabled={submitting}>
          {t('payment.backToShipping')}
        </Button>
        <Button
          onClick={handleSubmit}
          disabled={!stripe || !elements || submitting}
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
  zeroTotal = false,
  paymentProcessing,
  onBack,
  onPlaceOrder,
}: CheckoutPaymentFormProps) => {
  const { t } = useTranslation('checkout')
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
                <div className="rounded-md border border-success/20 bg-success/10 p-4">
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
            ) : clientSecret ? (
              <Elements stripe={getStripe()} options={{ clientSecret }}>
                <StripeCardSection
                  paymentProcessing={paymentProcessing}
                  onBack={onBack}
                  onPlaceOrder={onPlaceOrder}
                />
              </Elements>
            ) : (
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

'use client'

import { Button } from '@/components/ui/button'
import {
  buildCheckoutReturnBaseUrl,
  clearPendingCheckoutRedirect,
  savePendingCheckoutRedirect,
} from '@/lib/checkout-confirm'
import {
  buildRevolutMobileRedirectUrls,
  toRevolutMinorAmount,
  type RevolutMode,
} from '@/lib/revolut'
import RevolutCheckout from '@revolut/checkout'
import type { Locale as RevolutLocale, RevolutPaymentsModuleInstance } from '@revolut/checkout'
import { ArrowLeft, Loader2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

interface RevolutPaySectionProps {
  clientSecret: string
  checkoutSessionId?: string | null
  revolutPublicKey: string
  revolutMode: RevolutMode
  totalAmount: number
  currencyCode: string
  customerEmail?: string
  customerName?: string
  paymentProcessing: boolean
  onBack: () => void
  onPaymentInitiated?: (method: 'REVOLUT_PAY') => void
  onPlaceOrder: () => void | Promise<void>
}

export function RevolutPaySection({
  clientSecret,
  checkoutSessionId,
  revolutPublicKey,
  revolutMode,
  totalAmount,
  currencyCode,
  customerEmail,
  customerName,
  paymentProcessing,
  onBack,
  onPaymentInitiated,
  onPlaceOrder,
}: RevolutPaySectionProps) {
  const { t, i18n } = useTranslation('checkout')
  const containerRef = useRef<HTMLDivElement | null>(null)
  const onPlaceOrderRef = useRef(onPlaceOrder)
  const onPaymentInitiatedRef = useRef(onPaymentInitiated)

  useEffect(() => {
    onPlaceOrderRef.current = onPlaceOrder
  }, [onPlaceOrder])

  useEffect(() => {
    onPaymentInitiatedRef.current = onPaymentInitiated
  }, [onPaymentInitiated])

  const [mounting, setMounting] = useState(true)
  const [revolutError, setRevolutError] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)

  useEffect(() => {
    const target = containerRef.current
    if (!target || !revolutPublicKey || !clientSecret) return

    let cancelled = false
    let paymentsInstance: RevolutPaymentsModuleInstance | null = null

    target.innerHTML = ''

    const init = async () => {
      setMounting(true)
      setRevolutError(null)
      try {
        const sdkLocale: RevolutLocale | 'auto' =
          i18n.language === 'hu' || i18n.language === 'en' ? i18n.language : 'auto'

        const payments = await RevolutCheckout.payments({
          locale: sdkLocale,
          publicToken: revolutPublicKey,
          mode: revolutMode,
        })

        if (cancelled) {
          payments.destroy()
          return
        }
        paymentsInstance = payments

        const returnBaseUrl = buildCheckoutReturnBaseUrl(
          typeof window !== 'undefined' ? window.location : null,
        )
        const mobileRedirectUrls = buildRevolutMobileRedirectUrls(returnBaseUrl, checkoutSessionId)

        payments.revolutPay.mount(target, {
          currency: (currencyCode || 'HUF').toUpperCase(),
          totalAmount: toRevolutMinorAmount(totalAmount, currencyCode),
          createOrder: async () => {
            onPaymentInitiatedRef.current?.('REVOLUT_PAY')
            if (checkoutSessionId && typeof window !== 'undefined') {
              savePendingCheckoutRedirect(window.sessionStorage, {
                checkoutSessionId,
              })
            }
            return { publicId: clientSecret }
          },
          ...(mobileRedirectUrls ? { mobileRedirectUrls } : {}),
          ...(customerEmail || customerName
            ? {
                customer: {
                  ...(customerEmail ? { email: customerEmail } : {}),
                  ...(customerName ? { name: customerName } : {}),
                },
              }
            : {}),
          buttonStyle: {
            radius: 'none',
            size: 'large',
            variant: 'dark',
            action: 'pay',
          },
        })

        payments.revolutPay.on('payment', (event) => {
          if (cancelled) return
          const storage = typeof window !== 'undefined' ? window.sessionStorage : null

          if (event.type === 'success') {
            clearPendingCheckoutRedirect(storage)
            setRevolutError(null)
            setConfirming(true)
            Promise.resolve(onPlaceOrderRef.current()).finally(() => {
              if (!cancelled) setConfirming(false)
            })
          } else if (event.type === 'error') {
            clearPendingCheckoutRedirect(storage)
            setRevolutError(event.error?.message || t('payment.revolutFailed'))
          } else if (event.type === 'cancel') {
            clearPendingCheckoutRedirect(storage)
            setRevolutError(t('payment.revolutCancelled'))
          }
        })

        setMounting(false)
      } catch (err) {
        if (cancelled) return
        console.error('Failed to initialize Revolut Pay SDK:', err)
        setRevolutError(err instanceof Error ? err.message : t('payment.revolutFailed'))
        setMounting(false)
      }
    }

    void init()

    return () => {
      cancelled = true
      if (paymentsInstance) {
        try {
          paymentsInstance.revolutPay.destroy()
          paymentsInstance.destroy()
        } catch {
          // Ignore teardown errors if DOM node is already unmounted.
        }
      }
      target.innerHTML = ''
    }
  }, [
    clientSecret,
    checkoutSessionId,
    revolutPublicKey,
    revolutMode,
    totalAmount,
    currencyCode,
    customerEmail,
    customerName,
    i18n.language,
    t,
  ])

  const busy = confirming || paymentProcessing

  return (
    <div className="space-y-4">
      {mounting && (
        <div className="flex items-center justify-center py-6 text-muted-foreground text-sm">
          <Loader2 className="w-4 h-4 mr-2 animate-spin shrink-0" />
          <span>{t('payment.preparing')}</span>
        </div>
      )}

      <div
        ref={containerRef}
        className={mounting || busy ? 'opacity-60 pointer-events-none' : 'min-h-12'}
      />

      {busy && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="w-4 h-4 animate-spin shrink-0" />
          <span>{t('payment.processing')}</span>
        </div>
      )}

      {revolutError && <p className="text-sm text-destructive">{revolutError}</p>}

      <div className="flex justify-start pt-2">
        <Button
          type="button"
          variant="outline"
          onClick={onBack}
          disabled={busy}
          className="w-full sm:w-auto h-11 px-5 whitespace-normal text-center"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          <span>{t('payment.backToShipping')}</span>
        </Button>
      </div>
    </div>
  )
}

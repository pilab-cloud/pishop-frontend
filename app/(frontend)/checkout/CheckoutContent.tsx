'use client'

import { BreadcrumbBar } from '@/components/products/breadcrumb-bar'
import { Card, CardContent } from '@/components/ui/card'
import { cartToGaPayload, track } from '@/lib/analytics'
import { client } from '@/lib/client'
import {
  buildCheckoutReturnBaseUrl,
  clearPendingCheckoutRedirect,
  resolveRedirectCheckoutId,
} from '@/lib/checkout-confirm'
import {
  clearCheckoutDraft,
  getHighestReachableStep,
  isParcelBoxShippingMethod,
  stepToSlug,
  validateInfoStep,
  validateShippingStep,
  type CheckoutStep,
} from '@/lib/checkout-state'
import { CheckoutSession, type SavedAddress } from '@/lib/client/types'
import {
  filterAddressesByKind,
  getDefaultAddressForKind,
} from '@/lib/addresses-helpers'
import { savedPointToFoxPostPoint } from '@/lib/foxpost'
import type { CheckoutPaymentMethodChoice, RevolutMode } from '@/lib/revolut'
import { useAddressesStore } from '@/store/addresses-store'
import { useAuthStore } from '@/store/auth-store'
import { useCartStore } from '@/store/cart-store'
import { useCheckoutStore } from '@/store/checkout-store'
import { usePickupPointsStore } from '@/store/pickup-points-store'
import { CreditCard, MapPin, Truck } from 'lucide-react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { CheckoutEmptyCart } from './CheckoutEmptyCart'
import { CheckoutInformationForm } from './CheckoutInformationForm'
import { CheckoutShippingForm } from './CheckoutShippingForm'
import { CheckoutLoading } from './CheckoutLoading'
import { CheckoutOrderSummary } from './CheckoutOrderSummary'
import { CheckoutPaymentForm } from './CheckoutPaymentForm'
import { CheckoutSteps } from './CheckoutSteps'
import { FancyTitle } from '@/components/fancy-title'

interface CheckoutContentProps {
  stripePublishableKey?: string
  revolutPublicKey?: string
  revolutMode?: RevolutMode
}

export function CheckoutContent({
  stripePublishableKey,
  revolutPublicKey,
  revolutMode = 'sandbox',
}: CheckoutContentProps = {}) {
  const { t } = useTranslation('checkout')
  const { cart, isLoading, init, refresh, setShippingMethod } = useCartStore()
  const {
    hydrated,
    step: currentStep,
    formData,
    foxpostPoint,
    hydrate: hydrateCheckout,
    setStep,
    setField,
    setAddressField,
    setInvoiceSameAsShipping,
    setFoxpostPoint,
  } = useCheckoutStore()
  const { user, hydrated: authHydrated, hydrate: hydrateAuth } = useAuthStore()
  const {
    lastUsed,
    hydrated: pickupHydrated,
    hydrate: hydratePickupPoints,
    recordLastUsed,
  } = usePickupPointsStore()
  const {
    addresses: savedAddresses,
    hydrated: addressesHydrated,
    hydrate: hydrateAddresses,
    saveAddressIfNew,
  } = useAddressesStore()

  const router = useRouter()
  const searchParams = useSearchParams()
  const completeCheckoutId = searchParams.get('complete_checkout')
  const stripeSessionId = searchParams.get('stripe_session_id')
  const revolutStatus = searchParams.get('revolut_status')
  const urlStepSlug = searchParams.get('step')
  const handledRedirectRef = useRef<string | null>(null)
  const lastAutoRestoreKeyRef = useRef<string | null>(null)
  const lastSyncedShippingKeyRef = useRef<string>('')
  const lastSyncedMethodRef = useRef<string>('')
  const hydratedCartKeyRef = useRef<string | null>(null)
  const prefilledContactRef = useRef(false)
  const prefilledFoxpostRef = useRef(false)
  const prefilledAddressesRef = useRef(false)
  const trackedBeginCheckoutCartRef = useRef<string | null>(null)
  const trackedPaymentInfoKeyRef = useRef<string | null>(null)

  const [shippingMethodPrices, setShippingMethodPrices] = useState<
    Record<string, { amount: number; currencyCode: string }>
  >({})
  const [checkoutSession, setCheckoutSession] = useState<CheckoutSession | null>(null)
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<CheckoutPaymentMethodChoice>(
    !stripePublishableKey && revolutPublicKey ? 'REVOLUT_PAY' : 'CREDIT_CARD',
  )
  const [loadingSession, setLoadingSession] = useState(false)
  const [paymentProcessing, setPaymentProcessing] = useState(false)
  const [completingRedirect, setCompletingRedirect] = useState(
    Boolean((completeCheckoutId && revolutStatus !== 'cancel' && revolutStatus !== 'failure') || stripeSessionId),
  )
  const [orderRedirecting, setOrderRedirecting] = useState(false)
  const [couponCode, setCouponCode] = useState('')
  const [couponLoading, setCouponLoading] = useState(false)
  const [couponError, setCouponError] = useState<string | null>(null)
  const [giftCardCode, setGiftCardCode] = useState('')
  const [giftCardLoading, setGiftCardLoading] = useState(false)
  const [giftCardError, setGiftCardError] = useState<string | null>(null)
  const [checkoutError, setCheckoutError] = useState<string | null>(null)
  const [formErrors, setFormErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    init().catch((err) => {
      console.warn('Cart initialization failed:', err)
      setCheckoutError(
        'Cart service is currently unavailable. Some features may not work properly.',
      )
    })
  }, [init])

  // Load live admin-configured shipping rates (fail-soft to component defaults)
  useEffect(() => {
    let cancelled = false
    const loadShippingPrices = async () => {
      try {
        const providers = await client.getShippingProviders()
        const methodLists = await Promise.all(
          providers.map((provider) => client.getShippingMethods(provider.id)),
        )
        if (cancelled) return
        const nextPrices: Record<string, { amount: number; currencyCode: string }> = {}
        for (const methods of methodLists) {
          for (const method of methods) {
            if (method?.id && method.cost) {
              nextPrices[method.id] = {
                amount: method.cost.amount,
                currencyCode: method.cost.currencyCode,
              }
            }
          }
        }
        if (Object.keys(nextPrices).length > 0) {
          setShippingMethodPrices(nextPrices)
        }
      } catch (err) {
        console.warn('Failed to fetch live shipping rates, using defaults:', err)
      }
    }
    void loadShippingPrices()
    return () => {
      cancelled = true
    }
  }, [])

  // Hydrate persisted checkout draft once cart status is known (and again if cartId changes)
  const cartId = cart?.id ?? null
  useEffect(() => {
    if (!hydrated || !cart || cart.items.length === 0 || completingRedirect || orderRedirecting) {
      return
    }
    if (trackedBeginCheckoutCartRef.current === cart.id) return
    trackedBeginCheckoutCartRef.current = cart.id
    track({
      name: 'begin_checkout',
      params: cartToGaPayload(cart),
    })
  }, [hydrated, cart, completingRedirect, orderRedirecting])

  useEffect(() => {
    if (orderRedirecting) return
    if (isLoading && !cartId) return
    const key = cartId ?? '__empty__'
    if (hydratedCartKeyRef.current === key) return
    hydratedCartKeyRef.current = key
    hydrateCheckout(cartId, urlStepSlug)
  }, [cartId, isLoading, hydrateCheckout, urlStepSlug, orderRedirecting])

  useEffect(() => {
    if (!authHydrated) hydrateAuth()
  }, [authHydrated, hydrateAuth])

  useEffect(() => {
    if (!authHydrated) return
    void hydratePickupPoints(Boolean(user))
    if (user) {
      void hydrateAddresses(true)
    }
  }, [authHydrated, user, hydratePickupPoints, hydrateAddresses])

  // Prefill empty contact fields for signed-in shoppers without overriding edits
  useEffect(() => {
    if (!hydrated || !authHydrated || !user || prefilledContactRef.current) return
    prefilledContactRef.current = true
    if (!formData.firstName.trim() && user.firstName) {
      setField('firstName', user.firstName)
    }
    if (!formData.lastName.trim() && user.lastName) {
      setField('lastName', user.lastName)
    }
    if (!formData.email.trim() && user.email) {
      setField('email', user.email)
    }
  }, [hydrated, authHydrated, user, formData.firstName, formData.lastName, formData.email, setField])

  // Preselect last-used FoxPost point once for signed-in shoppers (never affects guest flows)
  useEffect(() => {
    if (
      !hydrated ||
      !authHydrated ||
      !pickupHydrated ||
      !user ||
      prefilledFoxpostRef.current
    ) {
      return
    }
    if (formData.shippingMethod !== 'foxpost') return
    if (formData.shippingDestination?.trim()) {
      prefilledFoxpostRef.current = true
      return
    }
    if (lastUsed?.provider !== 'foxpost') return
    prefilledFoxpostRef.current = true
    setField('shippingDestination', lastUsed.operatorId)
    setFoxpostPoint(savedPointToFoxPostPoint(lastUsed))
  }, [
    hydrated,
    authHydrated,
    pickupHydrated,
    user,
    formData.shippingMethod,
    formData.shippingDestination,
    lastUsed,
    setField,
    setFoxpostPoint,
  ])

  // Prefill empty shipping & billing addresses from saved profile defaults for signed-in shoppers
  useEffect(() => {
    if (!hydrated || !authHydrated || !addressesHydrated || !user || prefilledAddressesRef.current) {
      return
    }
    if (savedAddresses.length === 0) return
    prefilledAddressesRef.current = true

    const defaultShipping = getDefaultAddressForKind(savedAddresses, 'SHIPPING')
    if (defaultShipping && !formData.shippingAddress.address1.trim()) {
      setAddressField('shippingAddress', 'address1', defaultShipping.address1)
      if (defaultShipping.address2) {
        setAddressField('shippingAddress', 'address2', defaultShipping.address2)
      }
      setAddressField('shippingAddress', 'city', defaultShipping.city)
      if (defaultShipping.province) {
        setAddressField('shippingAddress', 'province', defaultShipping.province)
      }
      setAddressField('shippingAddress', 'zip', defaultShipping.zip)
      setAddressField('shippingAddress', 'country', defaultShipping.country || 'HU')
      if (!formData.phone.trim() && defaultShipping.phone) {
        setField('phone', defaultShipping.phone)
      }
    }

    const defaultBilling = getDefaultAddressForKind(savedAddresses, 'BILLING')
    if (defaultBilling && !formData.billingAddress.address1.trim()) {
      setAddressField('billingAddress', 'address1', defaultBilling.address1)
      if (defaultBilling.address2) {
        setAddressField('billingAddress', 'address2', defaultBilling.address2)
      }
      setAddressField('billingAddress', 'city', defaultBilling.city)
      if (defaultBilling.province) {
        setAddressField('billingAddress', 'province', defaultBilling.province)
      }
      setAddressField('billingAddress', 'zip', defaultBilling.zip)
      setAddressField('billingAddress', 'country', defaultBilling.country || 'HU')
      if (!formData.billingCompany.trim() && defaultBilling.company) {
        setField('billingCompany', defaultBilling.company)
      }
      if (!formData.billingTaxId.trim() && defaultBilling.taxId) {
        setField('billingTaxId', defaultBilling.taxId)
      }
      if (!formData.phone.trim() && defaultBilling.phone) {
        setField('phone', defaultBilling.phone)
      }
    }
  }, [
    hydrated,
    authHydrated,
    addressesHydrated,
    user,
    savedAddresses,
    formData.shippingAddress.address1,
    formData.billingAddress.address1,
    formData.billingCompany,
    formData.billingTaxId,
    formData.phone,
    setAddressField,
    setField,
  ])

  // Keep ?step=info|shipping|payment in sync without triggering full route transitions
  useEffect(() => {
    if (
      !hydrated ||
      completingRedirect ||
      orderRedirecting ||
      typeof window === 'undefined' ||
      window.location.pathname !== '/checkout'
    ) {
      return
    }
    const nextSlug = stepToSlug(currentStep)
    const params = new URLSearchParams(window.location.search)
    if (params.get('step') === nextSlug) return
    params.set('step', nextSlug)
    const qs = params.toString()
    window.history.replaceState(null, '', `${window.location.pathname}${qs ? `?${qs}` : ''}`)
  }, [hydrated, currentStep, completingRedirect, orderRedirecting])

  useEffect(() => {
    let cancelled = false
    const storage = typeof window !== 'undefined' ? window.sessionStorage : null
    const redirectCheckoutId = resolveRedirectCheckoutId(searchParams, storage)
    if (revolutStatus === 'cancel' || revolutStatus === 'failure') {
      clearPendingCheckoutRedirect(storage)
      void Promise.resolve().then(() => {
        if (cancelled) return
        setCompletingRedirect(false)
        setSelectedPaymentMethod('REVOLUT_PAY')
        setCheckoutError(
          revolutStatus === 'cancel' ? t('payment.revolutCancelled') : t('payment.revolutFailed'),
        )
        track({
          name: 'checkout_error',
          params: {
            checkout_step: 'payment',
            error_type: revolutStatus === 'cancel' ? 'revolut_cancelled' : 'revolut_failed',
          },
        })
      })
      return () => {
        cancelled = true
      }
    }
    if (!redirectCheckoutId) {
      if (stripeSessionId) {
        void Promise.resolve().then(() => {
          if (!cancelled) setCompletingRedirect(false)
        })
      }
      return () => {
        cancelled = true
      }
    }
    if (handledRedirectRef.current === redirectCheckoutId) {
      return () => {
        cancelled = true
      }
    }
    handledRedirectRef.current = redirectCheckoutId

    const finalizeRedirect = async () => {
      setCompletingRedirect(true)
      setPaymentProcessing(true)
      setCheckoutError(null)
      try {
        const updatedSession = await client.processPayment(redirectCheckoutId)
        if (updatedSession.status === 'PAYMENT_SUCCEEDED') {
          const order = await client.createOrder(redirectCheckoutId)
          const checkoutState = useCheckoutStore.getState()
          if (checkoutState.formData.shippingMethod === 'foxpost' && checkoutState.foxpostPoint) {
            void usePickupPointsStore
              .getState()
              .recordLastUsed(checkoutState.foxpostPoint, Boolean(useAuthStore.getState().user))
          }
          setOrderRedirecting(true)
          clearCheckoutDraft(typeof window !== 'undefined' ? window.localStorage : null)
          clearPendingCheckoutRedirect(storage)
          router.replace(`/order-confirmation?order_id=${encodeURIComponent(order.id)}`)
          return
        }
        setCheckoutError('Payment could not be confirmed. Please try again.')
        track({
          name: 'checkout_error',
          params: { checkout_step: 'payment', error_type: 'redirect_payment_unconfirmed' },
        })
        setCompletingRedirect(false)
      } catch (err) {
        console.error('Error finalizing redirected payment:', err)
        setCheckoutError(
          err instanceof Error ? err.message : 'An error occurred while finalizing your order.',
        )
        track({
          name: 'checkout_error',
          params: { checkout_step: 'payment', error_type: 'redirect_finalize_failed' },
        })
        setCompletingRedirect(false)
      } finally {
        clearPendingCheckoutRedirect(storage)
        setPaymentProcessing(false)
      }
    }

    void finalizeRedirect()
    return () => {
      cancelled = true
    }
  }, [completeCheckoutId, stripeSessionId, revolutStatus, searchParams, router, t])

  useEffect(() => {
    if (!hydrated || !cartId || !formData.shippingMethod) return

    const method = formData.shippingMethod
    const isPickup = isParcelBoxShippingMethod(method)
    const destinationKey = isPickup
      ? `${cartId}|${method}|${formData.shippingDestination || ''}|${formData.shippingAddress.city}|${formData.shippingAddress.zip}`
      : `${cartId}|${method}|${formData.shippingAddress.address1}|${formData.shippingAddress.city}|${formData.shippingAddress.province}|${formData.shippingAddress.zip}|${formData.firstName}|${formData.lastName}`

    if (lastSyncedShippingKeyRef.current === destinationKey) return
    const methodChanged = lastSyncedMethodRef.current !== method

    const updateShipping = async () => {
      lastSyncedShippingKeyRef.current = destinationKey
      lastSyncedMethodRef.current = method
      try {
        let destination = {}
        if (method === 'foxpost' && formData.shippingDestination) {
          destination = {
            parcelBox: { id: formData.shippingDestination },
          }
        } else if (method === 'dpd-pickup' && formData.shippingDestination) {
          destination = {
            pickupPoint: { id: formData.shippingDestination },
          }
        } else if (method === 'dpd' || method === 'foxpost-home') {
          destination = {
            address: {
              address: {
                ...formData.shippingAddress,
                firstName: formData.firstName.trim(),
                lastName: formData.lastName.trim(),
              },
              contactName: `${formData.firstName} ${formData.lastName}`.trim(),
            },
          }
        }
        await setShippingMethod(method, destination)
      } catch (err) {
        lastSyncedShippingKeyRef.current = ''
        console.error('Failed to update shipping method:', err)
      }
    }

    if (methodChanged) {
      void updateShipping()
      return
    }
    const timer = window.setTimeout(() => {
      void updateShipping()
    }, 300)
    return () => window.clearTimeout(timer)
  }, [
    hydrated,
    cartId,
    formData.shippingMethod,
    formData.shippingDestination,
    formData.shippingAddress,
    formData.firstName,
    formData.lastName,
    setShippingMethod,
  ])

  const translateErrors = useCallback(
    (rawErrors: Record<string, string>) => {
      const translated: Record<string, string> = {}
      for (const [key, msgKey] of Object.entries(rawErrors)) {
        translated[key] = t(msgKey)
      }
      return translated
    },
    [t],
  )

  const validateAllInfo = useCallback(() => {
    const errors = translateErrors(validateInfoStep(formData))
    setFormErrors(errors)
    const keys = Object.keys(errors)
    if (keys.length > 0) {
      track({
        name: 'checkout_error',
        params: { checkout_step: 'info', error_type: `validation:${keys[0]}` },
      })
    }
    return keys.length === 0
  }, [formData, translateErrors])

  const validateShippingInfo = useCallback(() => {
    const errors = translateErrors(validateShippingStep(formData))
    setFormErrors(errors)
    const keys = Object.keys(errors)
    if (keys.length > 0) {
      track({
        name: 'checkout_error',
        params: { checkout_step: 'shipping', error_type: `validation:${keys[0]}` },
      })
    }
    return keys.length === 0
  }, [formData, translateErrors])

  const isParcelBoxMethod = useCallback(
    () => isParcelBoxShippingMethod(formData.shippingMethod),
    [formData.shippingMethod],
  )

  const buildResolvedShippingAddress = useCallback(() => {
    const recipient = {
      firstName: formData.firstName.trim(),
      lastName: formData.lastName.trim(),
    }

    if (formData.shippingMethod === 'foxpost' && foxpostPoint) {
      return {
        ...recipient,
        address1: `FoxPost: ${foxpostPoint.name} (${foxpostPoint.operator_id}) - ${foxpostPoint.address}`,
        address2: '',
        city: foxpostPoint.city,
        province: foxpostPoint.city,
        zip: foxpostPoint.zip,
        country: 'HU',
      }
    }

    if (formData.shippingMethod === 'dpd-pickup') {
      return {
        ...recipient,
        address1: `DPD Pickup: ${formData.shippingDestination?.trim() || ''}`,
        address2: '',
        city: formData.shippingAddress.city.trim(),
        province: formData.shippingAddress.city.trim(),
        zip: formData.shippingAddress.zip.trim(),
        country: 'HU',
      }
    }

    return {
      ...formData.shippingAddress,
      ...recipient,
    }
  }, [formData.firstName, formData.lastName, formData.shippingAddress, formData.shippingDestination, formData.shippingMethod, foxpostPoint])

  const buildCustomerData = useCallback(() => {
    const recipient = {
      firstName: formData.firstName.trim(),
      lastName: formData.lastName.trim(),
    }

    // Parcel-box deliveries have no street address, so they always need an
    // explicitly entered billing address even if "same as shipping" is ticked.
    const billingSameAsShipping = formData.invoiceSameAsShipping && !isParcelBoxMethod()
    const resolvedShippingAddress = buildResolvedShippingAddress()

    const billingAddress = billingSameAsShipping
      ? { ...resolvedShippingAddress }
      : { ...formData.billingAddress, ...recipient }

    return {
      email: formData.email.trim(),
      firstName: formData.firstName.trim(),
      lastName: formData.lastName.trim(),
      phone: formData.phone.trim() || undefined,
      isGuest: !user,
      shippingAddress: resolvedShippingAddress,
      billingAddress: {
        ...billingAddress,
        company: formData.billingCompany.trim() || undefined,
      },
    }
  }, [
    buildResolvedShippingAddress,
    formData.billingAddress,
    formData.billingCompany,
    formData.email,
    formData.firstName,
    formData.invoiceSameAsShipping,
    formData.lastName,
    formData.phone,
    isParcelBoxMethod,
    user,
  ])

  const persistCheckoutAddressesToProfile = useCallback(() => {
    if (!user) return
    const firstName = formData.firstName.trim() || user.firstName || ''
    const lastName = formData.lastName.trim() || user.lastName || ''
    if (!firstName || !lastName) return
    const phone = formData.phone.trim() || undefined
    const isParcel = isParcelBoxMethod()
    const billingSameAsShipping = formData.invoiceSameAsShipping && !isParcel

    if (!isParcel && formData.shippingAddress.address1.trim() && formData.shippingAddress.city.trim()) {
      void saveAddressIfNew(
        {
          type: 'SHIPPING',
          firstName,
          lastName,
          address1: formData.shippingAddress.address1.trim(),
          address2: formData.shippingAddress.address2?.trim() || undefined,
          city: formData.shippingAddress.city.trim(),
          province: formData.shippingAddress.province?.trim() || undefined,
          zip: formData.shippingAddress.zip.trim(),
          country: formData.shippingAddress.country || 'HU',
          phone,
        },
        true,
      )
    }

    const billSrc = billingSameAsShipping ? formData.shippingAddress : formData.billingAddress
    if (billSrc.address1.trim() && billSrc.city.trim()) {
      void saveAddressIfNew(
        {
          type: 'BILLING',
          firstName,
          lastName,
          company: formData.billingCompany.trim() || undefined,
          taxId: formData.billingTaxId.trim() || undefined,
          address1: billSrc.address1.trim(),
          address2: billSrc.address2?.trim() || undefined,
          city: billSrc.city.trim(),
          province: billSrc.province?.trim() || undefined,
          zip: billSrc.zip.trim(),
          country: billSrc.country || 'HU',
          phone,
        },
        true,
      )
    }
  }, [
    formData.billingAddress,
    formData.billingCompany,
    formData.billingTaxId,
    formData.firstName,
    formData.invoiceSameAsShipping,
    formData.lastName,
    formData.phone,
    formData.shippingAddress,
    isParcelBoxMethod,
    saveAddressIfNew,
    user,
  ])

  const buildCheckoutMetadata = useCallback(() => {
    const metadata: Record<string, string> = {
      shippingMethod: formData.shippingMethod,
    }
    const returnUrl = buildCheckoutReturnBaseUrl(
      typeof window !== 'undefined' ? window.location : null,
    )
    if (returnUrl) metadata.returnUrl = returnUrl
    const taxId = formData.billingTaxId.trim()
    if (taxId) metadata.taxId = taxId
    if (formData.shippingMethod === 'foxpost') {
      const pointId = foxpostPoint?.operator_id || formData.shippingDestination?.trim()
      if (pointId) metadata.pickupPointId = pointId
    } else if (formData.shippingMethod === 'dpd-pickup') {
      const pointId = formData.shippingDestination?.trim()
      if (pointId) metadata.pickupPointId = pointId
    }
    return metadata
  }, [formData.billingTaxId, formData.shippingDestination, formData.shippingMethod, foxpostPoint])

  const buildShippingData = useCallback(
    () => ({
      methodId: formData.shippingMethod,
      address: buildResolvedShippingAddress(),
    }),
    [buildResolvedShippingAddress, formData.shippingMethod],
  )

  const goToPayment = useCallback(async () => {
    if (!validateAllInfo()) {
      setStep(1)
      return
    }
    if (!validateShippingInfo()) {
      setStep(2)
      return
    }
    if (!cart) {
      setCheckoutError('Cart not available. Please refresh the page.')
      return
    }

    setLoadingSession(true)
    setCheckoutError(null)
    try {
      const session = await client.createCheckout(
        cart.id,
        buildCustomerData(),
        buildShippingData(),
        buildCheckoutMetadata(),
        selectedPaymentMethod,
      )
      setCheckoutSession(session)
      track({
        name: 'add_shipping_info',
        params: {
          ...cartToGaPayload(cart),
          shipping_tier: formData.shippingMethod || 'unknown',
        },
      })
      if (formData.shippingMethod === 'foxpost' && foxpostPoint) {
        void recordLastUsed(foxpostPoint, Boolean(user))
      }
      persistCheckoutAddressesToProfile()
      const sessionCartTotals = session.cart?.totals
      if (
        sessionCartTotals &&
        (sessionCartTotals.shipping?.amount !== cart.totals?.shipping?.amount ||
          sessionCartTotals.tax?.amount !== cart.totals?.tax?.amount ||
          sessionCartTotals.total?.amount !== cart.totals?.total?.amount)
      ) {
        void refresh()
      }
      setStep(3)
    } catch (err) {
      console.error('Error creating checkout session:', err)
      setCheckoutError(
        err instanceof Error ? err.message : 'Failed to start payment. Please try again.',
      )
      track({
        name: 'checkout_error',
        params: { checkout_step: 'shipping', error_type: 'session_create_failed' },
      })
    } finally {
      setLoadingSession(false)
    }
  }, [
    buildCheckoutMetadata,
    buildCustomerData,
    buildShippingData,
    cart,
    formData.shippingMethod,
    foxpostPoint,
    persistCheckoutAddressesToProfile,
    recordLastUsed,
    refresh,
    selectedPaymentMethod,
    setStep,
    user,
    validateAllInfo,
    validateShippingInfo,
  ])

  // Auto-restore the live Stripe Checkout Session after a reload on Step 3
  useEffect(() => {
    if (
      !hydrated ||
      currentStep !== 3 ||
      !cart ||
      cart.items.length === 0 ||
      checkoutSession ||
      loadingSession ||
      completingRedirect ||
      orderRedirecting
    ) {
      return
    }
    const restoreKey = `${cart.id}:${currentStep}`
    if (lastAutoRestoreKeyRef.current === restoreKey) return
    lastAutoRestoreKeyRef.current = restoreKey

    const restoreSession = async () => {
      setLoadingSession(true)
      setCheckoutError(null)
      try {
        const session = await client.createCheckout(
          cart.id,
          buildCustomerData(),
          buildShippingData(),
          buildCheckoutMetadata(),
          selectedPaymentMethod,
        )
        setCheckoutSession(session)
      } catch (err) {
        console.error('Error restoring checkout session:', err)
        setCheckoutError(
          err instanceof Error ? err.message : 'Failed to start payment. Please try again.',
        )
      } finally {
        setLoadingSession(false)
      }
    }

    void restoreSession()
  }, [
    hydrated,
    currentStep,
    cart,
    checkoutSession,
    loadingSession,
    completingRedirect,
    orderRedirecting,
    buildCustomerData,
    buildShippingData,
    buildCheckoutMetadata,
    selectedPaymentMethod,
  ])

  const handleSelectPaymentMethod = useCallback(
    async (method: CheckoutPaymentMethodChoice) => {
      if (method === selectedPaymentMethod) return
      setSelectedPaymentMethod(method)
      setCheckoutError(null)
      if (!cart) return
      if (method === 'REVOLUT_PAY' && !revolutPublicKey) return
      if (method === 'CREDIT_CARD' && !stripePublishableKey) return
      if (
        checkoutSession?.payment?.clientSecret &&
        checkoutSession.payment.selectedMethod?.type === method
      ) {
        return
      }

      setLoadingSession(true)
      try {
        const updatedSession = await client.createCheckout(
          cart.id,
          buildCustomerData(),
          buildShippingData(),
          buildCheckoutMetadata(),
          method,
        )
        setCheckoutSession(updatedSession)
      } catch (err) {
        console.error('Error switching checkout payment method:', err)
        setCheckoutSession(null)
        setCheckoutError(
          err instanceof Error ? err.message : 'Failed to initialize selected payment method.',
        )
      } finally {
        setLoadingSession(false)
      }
    },
    [
      selectedPaymentMethod,
      cart,
      revolutPublicKey,
      stripePublishableKey,
      checkoutSession,
      buildCustomerData,
      buildShippingData,
      buildCheckoutMetadata,
    ],
  )

  const handlePaymentInitiated = useCallback(
    (method: CheckoutPaymentMethodChoice | 'GIFT_CARD') => {
      if (!cart || cart.items.length === 0) return
      const key = `${cart.id}:${method}`
      if (trackedPaymentInfoKeyRef.current === key) return
      trackedPaymentInfoKeyRef.current = key
      track({
        name: 'add_payment_info',
        params: {
          ...cartToGaPayload(cart),
          payment_type: method,
        },
      })
    },
    [cart],
  )

  const handleStepSelect = (targetStep: CheckoutStep) => {
    if (targetStep === 1 || targetStep === 2) {
      setFormErrors({})
      setStep(targetStep)
      return
    }
    lastAutoRestoreKeyRef.current = null
    void goToPayment()
  }

  // Called after Stripe has already confirmed the Checkout Session client-side.
  const handlePlaceOrder = async () => {
    if (!checkoutSession) {
      setCheckoutError('Checkout session not found. Please go back and try again.')
      return
    }

    setPaymentProcessing(true)
    setCheckoutError(null)
    try {
      const updatedSession = await client.processPayment(checkoutSession.id)

      if (updatedSession.status === 'PAYMENT_SUCCEEDED') {
        const order = await client.createOrder(checkoutSession.id)
        if (formData.shippingMethod === 'foxpost' && foxpostPoint) {
          void recordLastUsed(foxpostPoint, Boolean(user))
        }
        setOrderRedirecting(true)
        clearCheckoutDraft(typeof window !== 'undefined' ? window.localStorage : null)
        clearPendingCheckoutRedirect(typeof window !== 'undefined' ? window.sessionStorage : null)
        router.replace(`/order-confirmation?order_id=${encodeURIComponent(order.id)}`)
        return
      } else {
        setCheckoutError('Payment could not be confirmed. Please try again.')
        track({
          name: 'checkout_error',
          params: { checkout_step: 'payment', error_type: 'payment_unconfirmed' },
        })
      }
    } catch (err) {
      console.error('Error finalizing order:', err)
      setCheckoutError(
        err instanceof Error ? err.message : 'An error occurred while finalizing your order.',
      )
      track({
        name: 'checkout_error',
        params: { checkout_step: 'payment', error_type: 'order_finalize_failed' },
      })
    } finally {
      setPaymentProcessing(false)
    }
  }

  const handleInputChange = (field: string, value: string) => {
    setField(field as keyof typeof formData, value)
  }

  const handleAddressChange = (
    addressType: 'shippingAddress' | 'billingAddress',
    field: string,
    value: string,
  ) => {
    setAddressField(addressType, field, value)
  }

  const applyCoupon = async () => {
    if (!couponCode.trim() || !cart) return

    setCouponLoading(true)
    setCouponError(null)

    try {
      await client.applyCoupon(couponCode.trim())
      track({
        name: 'apply_coupon',
        params: { coupon: couponCode.trim(), success: true, location: 'checkout' },
      })
      refresh()
      setCouponCode('')
      if (checkoutSession) {
        try {
          const updatedSession = await client.createCheckout(
            cart.id,
            buildCustomerData(),
            buildShippingData(),
            buildCheckoutMetadata(),
            selectedPaymentMethod,
          )
          setCheckoutSession(updatedSession)
        } catch (err) {
          console.error('Error updating checkout session after coupon:', err)
          setCheckoutError('Failed to update checkout session after applying coupon')
        }
      }
    } catch (err) {
      track({
        name: 'apply_coupon',
        params: { coupon: couponCode.trim(), success: false, location: 'checkout' },
      })
      console.error('Error applying coupon:', err)
      setCouponError(err instanceof Error ? err.message : 'Invalid or expired coupon code')
    } finally {
      setCouponLoading(false)
    }
  }

  const removeCoupon = async (couponId: string) => {
    if (!cart) return

    setCouponLoading(true)
    setCouponError(null)

    try {
      await client.removeCoupon(couponId)
      refresh()
      if (checkoutSession) {
        try {
          const updatedSession = await client.createCheckout(
            cart.id,
            buildCustomerData(),
            buildShippingData(),
            buildCheckoutMetadata(),
            selectedPaymentMethod,
          )
          setCheckoutSession(updatedSession)
        } catch (err) {
          console.error('Error updating checkout session after removing coupon:', err)
          setCheckoutError('Failed to update checkout session after removing coupon')
        }
      }
    } catch (err) {
      console.error('Error removing coupon:', err)
      setCouponError(err instanceof Error ? err.message : 'Failed to remove coupon')
    } finally {
      setCouponLoading(false)
    }
  }

  const applyGiftCard = async () => {
    if (!giftCardCode.trim() || !cart) return
    if (checkoutSession) {
      setGiftCardError(t('summary.giftCardBeforePayment'))
      return
    }

    setGiftCardLoading(true)
    setGiftCardError(null)

    try {
      await client.applyGiftCard(giftCardCode.trim())
      refresh()
      setGiftCardCode('')
    } catch (err) {
      console.error('Error booking gift card:', err)
      setGiftCardError(
        err instanceof Error ? err.message : 'Invalid or unavailable gift card',
      )
    } finally {
      setGiftCardLoading(false)
    }
  }

  const removeGiftCard = async (code: string) => {
    if (!cart) return
    if (checkoutSession) {
      setGiftCardError(t('summary.giftCardBeforePayment'))
      return
    }

    setGiftCardLoading(true)
    setGiftCardError(null)

    try {
      await client.removeGiftCard(code)
      refresh()
    } catch (err) {
      console.error('Error releasing gift card:', err)
      setGiftCardError(err instanceof Error ? err.message : 'Failed to release gift card')
    } finally {
      setGiftCardLoading(false)
    }
  }

  if (orderRedirecting || completingRedirect) {
    return <CheckoutLoading />
  }

  if (isLoading && !cart) {
    return <CheckoutLoading />
  }

  if (!cart || cart.items.length === 0) {
    return <CheckoutEmptyCart />
  }

  const applySavedAddress = (kind: 'shippingAddress' | 'billingAddress', addr: SavedAddress) => {
    setAddressField(kind, 'address1', addr.address1)
    setAddressField(kind, 'address2', addr.address2 || '')
    setAddressField(kind, 'city', addr.city)
    setAddressField(kind, 'province', addr.province || '')
    setAddressField(kind, 'zip', addr.zip)
    setAddressField(kind, 'country', addr.country || 'HU')
    if (kind === 'billingAddress') {
      setField('billingCompany', addr.company || '')
      setField('billingTaxId', addr.taxId || '')
    }
  }

  const savedShippingAddresses = user ? filterAddressesByKind(savedAddresses, 'SHIPPING') : []
  const savedBillingAddresses = user ? filterAddressesByKind(savedAddresses, 'BILLING') : []

  const reachableStep = getHighestReachableStep(formData)

  return (
    <>
      <BreadcrumbBar
        segments={[
          {
            name: t('breadcrumbs.cart'),
            href: '/cart',
          },
          {
            name: t('breadcrumbs.checkout'),
            href: '/checkout',
          },
        ]}
      />
      <div className="max-w-[1200px] mx-auto px-3 sm:px-6 py-4 sm:py-8 min-h-screen overflow-x-clip">
        <div className="flex flex-col lg:flex-row gap-6 lg:gap-8">
          <div className="flex-1 min-w-0 space-y-4 sm:space-y-6">
            <div>
              <h1 className="text-2xl sm:text-3xl font-heading font-bold tracking-tight mb-1">
                {t('title')}
              </h1>
              <p className="text-sm text-muted-foreground">{t('subtitle')}</p>
            </div>

            {checkoutError && (
              <Card className="border-destructive/50 bg-destructive/5">
                <CardContent className="p-3 sm:p-4">
                  <p className="text-sm text-destructive">{checkoutError}</p>
                </CardContent>
              </Card>
            )}

            <CheckoutSteps
              currentStep={currentStep}
              reachableStep={reachableStep}
              onStepSelect={handleStepSelect}
              disabled={paymentProcessing || loadingSession}
            />

            <section className="bg-background md:border md:border-border md:p-6 space-y-5">
              <h2 className="flex items-center gap-2 text-lg sm:text-xl font-heading font-bold border-b border-border pb-3">
                {currentStep === 1 && (
                  <>
                    <MapPin className="w-5 h-5 shrink-0" />
                    <FancyTitle label={t('stepTitles.information')} className="whitespace-normal" />
                  </>
                )}
                {currentStep === 2 && (
                  <>
                    <Truck className="w-5 h-5 shrink-0" />
                    <FancyTitle label={t('stepTitles.shipping')} className="whitespace-normal" />
                  </>
                )}
                {currentStep === 3 && (
                  <>
                    <CreditCard className="w-5 h-5 shrink-0" />
                    <FancyTitle label={t('stepTitles.payment')} className="whitespace-normal" />
                  </>
                )}
              </h2>

              {currentStep === 1 && (
                <CheckoutInformationForm
                  formData={{
                    email: formData.email,
                    firstName: formData.firstName,
                    lastName: formData.lastName,
                    phone: formData.phone,
                  }}
                  formErrors={formErrors}
                  onInputChange={handleInputChange}
                  onNext={() => {
                    if (validateAllInfo()) setStep(2)
                  }}
                />
              )}

              {currentStep === 2 && (
                <CheckoutShippingForm
                  formData={{
                    shippingMethod: formData.shippingMethod,
                    shippingDestination: formData.shippingDestination,
                    shippingAddress: formData.shippingAddress,
                    billingAddress: formData.billingAddress,
                    invoiceSameAsShipping: formData.invoiceSameAsShipping,
                    billingCompany: formData.billingCompany,
                    billingTaxId: formData.billingTaxId,
                  }}
                  formErrors={formErrors}
                  shippingMethodPrices={shippingMethodPrices}
                  savedShippingAddresses={savedShippingAddresses}
                  savedBillingAddresses={savedBillingAddresses}
                  onApplySavedShippingAddress={(addr) => applySavedAddress('shippingAddress', addr)}
                  onApplySavedBillingAddress={(addr) => applySavedAddress('billingAddress', addr)}
                  onInputChange={handleInputChange}
                  onFoxPostSelect={setFoxpostPoint}
                  onAddressChange={handleAddressChange}
                  onBillingSameChange={setInvoiceSameAsShipping}
                  onBack={() => {
                    setFormErrors({})
                    setStep(1)
                  }}
                  onNext={() => {
                    lastAutoRestoreKeyRef.current = null
                    void goToPayment()
                  }}
                />
              )}

              {currentStep === 3 && (
                <CheckoutPaymentForm
                  clientSecret={checkoutSession?.payment?.clientSecret ?? null}
                  checkoutSessionId={checkoutSession?.id ?? null}
                  selectedPaymentMethod={selectedPaymentMethod}
                  onSelectPaymentMethod={(method) => void handleSelectPaymentMethod(method)}
                  customerEmail={
                    checkoutSession?.customer?.email || formData.email.trim() || undefined
                  }
                  customerName={
                    `${formData.firstName.trim()} ${formData.lastName.trim()}`.trim() || undefined
                  }
                  totalAmount={checkoutSession?.totals?.total?.amount ?? cart.totals?.total?.amount ?? 0}
                  currencyCode={
                    checkoutSession?.totals?.total?.currencyCode ??
                    cart.totals?.total?.currencyCode ??
                    'HUF'
                  }
                  stripePublishableKey={stripePublishableKey}
                  revolutPublicKey={revolutPublicKey}
                  revolutMode={revolutMode}
                  loadingSession={loadingSession}
                  zeroTotal={(checkoutSession?.totals?.total?.amount ?? -1) === 0}
                  paymentProcessing={paymentProcessing || loadingSession}
                  onBack={() => {
                    setFormErrors({})
                    setStep(2)
                  }}
                  onPaymentInitiated={handlePaymentInitiated}
                  onPlaceOrder={handlePlaceOrder}
                />
              )}
            </section>
          </div>

          <CheckoutOrderSummary
            cart={cart}
            couponCode={couponCode}
            couponLoading={couponLoading}
            couponError={couponError}
            onCouponCodeChange={setCouponCode}
            onApplyCoupon={applyCoupon}
            onRemoveCoupon={removeCoupon}
            giftCardCode={giftCardCode}
            giftCardLoading={giftCardLoading}
            giftCardError={giftCardError}
            giftCardDisabled={!!checkoutSession}
            onGiftCardCodeChange={setGiftCardCode}
            onApplyGiftCard={applyGiftCard}
            onRemoveGiftCard={removeGiftCard}
          />
        </div>
      </div>
    </>
  )
}

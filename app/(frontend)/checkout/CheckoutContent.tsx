'use client'

import { BreadcrumbBar } from '@/components/products/breadcrumb-bar'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { client } from '@/lib/client'
import { CheckoutSession } from '@/lib/client/types'
import { useCartStore } from '@/store/cart-store'
import { CreditCard, MapPin, Truck } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { CheckoutEmptyCart } from './CheckoutEmptyCart'
import { CheckoutInformationForm } from './CheckoutInformationForm'
import { CheckoutShippingForm } from './CheckoutShippingForm'
import { CheckoutLoading } from './CheckoutLoading'
import { CheckoutOrderSummary } from './CheckoutOrderSummary'
import { CheckoutPaymentForm } from './CheckoutPaymentForm'
import { CheckoutSteps } from './CheckoutSteps'
import { FancyTitle } from '@/components/fancy-title'

interface CheckoutFormData {
  email: string
  firstName: string
  lastName: string
  phone: string
  shippingMethod: string
  shippingDestination?: string
  shippingAddress: {
    address1: string
    address2?: string
    city: string
    province: string
    country: string
    zip: string
  }
  billingAddress: {
    address1: string
    address2?: string
    city: string
    province: string
    country: string
    zip: string
  }
  invoiceSameAsShipping: boolean
  billingCompany: string
  billingTaxId: string
}

export function CheckoutContent() {
  const { t } = useTranslation('checkout')
  const { cart, isLoading, error, init, refresh, setShippingMethod } = useCartStore()
  const router = useRouter()

  const [currentStep, setCurrentStep] = useState(1)
  const [checkoutSession, setCheckoutSession] = useState<CheckoutSession | null>(null)
  const [loadingSession, setLoadingSession] = useState(false)
  const [paymentProcessing, setPaymentProcessing] = useState(false)
  const [couponCode, setCouponCode] = useState('')
  const [couponLoading, setCouponLoading] = useState(false)
  const [couponError, setCouponError] = useState<string | null>(null)
  const [giftCardCode, setGiftCardCode] = useState('')
  const [giftCardLoading, setGiftCardLoading] = useState(false)
  const [giftCardError, setGiftCardError] = useState<string | null>(null)
  const [checkoutError, setCheckoutError] = useState<string | null>(null)
  const [formErrors, setFormErrors] = useState<Record<string, string>>({})
  const [formData, setFormData] = useState<CheckoutFormData>({
    email: '',
    firstName: '',
    lastName: '',
    phone: '',
    shippingMethod: 'foxpost',
    shippingDestination: '',
    shippingAddress: {
      address1: '',
      address2: '',
      city: '',
      province: '',
      country: 'HU',
      zip: '',
    },
    billingAddress: {
      address1: '',
      address2: '',
      city: '',
      province: '',
      country: 'HU',
      zip: '',
    },
    invoiceSameAsShipping: true,
    billingCompany: '',
    billingTaxId: '',
  })

  useEffect(() => {
    init().catch((error) => {
      console.warn('Cart initialization failed:', error)
      setCheckoutError(
        'Cart service is currently unavailable. Some features may not work properly.',
      )
    })
  }, [init])

  useEffect(() => {
    if (cart && formData.shippingMethod) {
      const updateShipping = async () => {
        try {
          let destination = {}
          if (
            (formData.shippingMethod === 'foxpost' || formData.shippingMethod === 'gls') &&
            formData.shippingDestination
          ) {
            destination = {
              parcelBox: { id: formData.shippingDestination },
            }
          } else if (formData.shippingMethod === 'mpl' || formData.shippingMethod === 'sameday') {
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
          await setShippingMethod(formData.shippingMethod, destination)
        } catch (error) {
          console.error('Failed to update shipping method:', error)
        }
      }
      updateShipping()
    }
  }, [
    formData.shippingMethod,
    formData.shippingDestination,
    formData.shippingAddress,
    formData.firstName,
    formData.lastName,
    cart,
    setShippingMethod,
  ])

  const validateAllInfo = () => {
    const errors: Record<string, string> = {}

    if (!formData.firstName.trim()) errors.firstName = t('errors.firstName')
    if (!formData.lastName.trim()) errors.lastName = t('errors.lastName')
    if (!formData.email.trim()) errors.email = t('errors.emailRequired')
    else if (!/\S+@\S+\.\S+/.test(formData.email)) errors.email = t('errors.emailInvalid')

    setFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  const validateShippingInfo = () => {
    const errors: Record<string, string> = {}

    if (
      (formData.shippingMethod === 'foxpost' || formData.shippingMethod === 'gls') &&
      !formData.shippingDestination?.trim()
    ) {
      errors.shippingDestination = t('errors.pickup')
    }

    if (formData.shippingMethod === 'mpl' || formData.shippingMethod === 'sameday') {
      if (!formData.shippingAddress.address1.trim()) errors.shippingAddress1 = t('errors.address')
      if (!formData.shippingAddress.city.trim()) errors.shippingCity = t('errors.city')
      if (!formData.shippingAddress.province.trim()) errors.shippingProvince = t('errors.province')
      if (!formData.shippingAddress.zip.trim()) errors.shippingZip = t('errors.zip')
    }

    // Invoicing data: when the billing address differs from the shipping one
    // (or the order is delivered to a parcel box, which has no street address),
    // it has to be complete before a payment session is created.
    if (!formData.invoiceSameAsShipping || isParcelBoxMethod()) {
      if (!formData.billingAddress.address1.trim())
        errors.billingAddress1 = t('errors.billingAddress')
      if (!formData.billingAddress.city.trim()) errors.billingCity = t('errors.billingCity')
      if (!formData.billingAddress.zip.trim()) errors.billingZip = t('errors.billingZip')
    }

    setFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  const isParcelBoxMethod = () =>
    formData.shippingMethod === 'foxpost' || formData.shippingMethod === 'gls'

  const buildCustomerData = () => {
    const recipient = {
      firstName: formData.firstName.trim(),
      lastName: formData.lastName.trim(),
    }

    // Parcel-box deliveries have no street address, so they always need an
    // explicitly entered billing address even if "same as shipping" is ticked.
    const billingSameAsShipping = formData.invoiceSameAsShipping && !isParcelBoxMethod()

    const billingAddress = billingSameAsShipping
      ? { ...formData.shippingAddress, ...recipient }
      : { ...formData.billingAddress, ...recipient }

    return {
      email: formData.email.trim(),
      firstName: formData.firstName.trim(),
      lastName: formData.lastName.trim(),
      phone: formData.phone.trim() || undefined,
      isGuest: true,
      shippingAddress: {
        ...formData.shippingAddress,
        ...recipient,
      },
      billingAddress: {
        ...billingAddress,
        company: formData.billingCompany.trim() || undefined,
      },
    }
  }

  // The billing tax number has no dedicated GraphQL input field, so it travels
  // in the checkout metadata (and is available to order processing).
  const buildCheckoutMetadata = () => {
    const taxId = formData.billingTaxId.trim()
    return taxId ? { taxId } : undefined
  }

  const buildShippingData = () => ({
    methodId: formData.shippingMethod,
    address: {
      ...formData.shippingAddress,
      firstName: formData.firstName.trim(),
      lastName: formData.lastName.trim(),
    },
  })

  // Creates the checkout session (and its Stripe PaymentIntent + clientSecret)
  // once, when the user first reaches the payment step, so Stripe Elements
  // has a clientSecret to mount against before any card details are entered.
  const goToPayment = async () => {
    if (!validateShippingInfo()) return
    if (!cart) {
      setCheckoutError('Cart not available. Please refresh the page.')
      return
    }

    if (checkoutSession) {
      setCurrentStep(3)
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
      )
      setCheckoutSession(session)
      setCurrentStep(3)
    } catch (error) {
      console.error('Error creating checkout session:', error)
      setCheckoutError(
        error instanceof Error ? error.message : 'Failed to start payment. Please try again.',
      )
    } finally {
      setLoadingSession(false)
    }
  }

  // Called after Stripe has already confirmed the PaymentIntent client-side.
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
        router.push(`/order-confirmation?order_id=${order.id}`)
      } else {
        setCheckoutError('Payment could not be confirmed. Please try again.')
      }
    } catch (error) {
      console.error('Error finalizing order:', error)
      setCheckoutError(
        error instanceof Error ? error.message : 'An error occurred while finalizing your order.',
      )
    } finally {
      setPaymentProcessing(false)
    }
  }

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }))
  }

  const handleAddressChange = (
    addressType: 'shippingAddress' | 'billingAddress',
    field: string,
    value: string,
  ) => {
    setFormData((prev) => ({
      ...prev,
      [addressType]: {
        ...prev[addressType],
        [field]: value,
      },
    }))
  }

  const applyCoupon = async () => {
    if (!couponCode.trim() || !cart) return

    setCouponLoading(true)
    setCouponError(null)

    try {
      await client.applyCoupon(couponCode.trim())
      refresh()
      setCouponCode('')
      if (checkoutSession) {
        try {
          const updatedSession = await client.createCheckout(
            cart.id,
            buildCustomerData(),
            buildShippingData(),
            buildCheckoutMetadata(),
          )
          setCheckoutSession(updatedSession)
        } catch (error) {
          console.error('Error updating checkout session after coupon:', error)
          setCheckoutError('Failed to update checkout session after applying coupon')
        }
      }
    } catch (error) {
      console.error('Error applying coupon:', error)
      setCouponError(error instanceof Error ? error.message : 'Invalid or expired coupon code')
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
          )
          setCheckoutSession(updatedSession)
        } catch (error) {
          console.error('Error updating checkout session after removing coupon:', error)
          setCheckoutError('Failed to update checkout session after removing coupon')
        }
      }
    } catch (error) {
      console.error('Error removing coupon:', error)
      setCouponError(error instanceof Error ? error.message : 'Failed to remove coupon')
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
      if (checkoutSession) {
        try {
          const updatedSession = await client.createCheckout(
            cart.id,
            buildCustomerData(),
            buildShippingData(),
            buildCheckoutMetadata(),
          )
          setCheckoutSession(updatedSession)
        } catch (error) {
          console.error('Error updating checkout session after booking gift card:', error)
          setCheckoutError('Failed to update checkout session after booking gift card')
        }
      }
    } catch (error) {
      console.error('Error booking gift card:', error)
      setGiftCardError(
        error instanceof Error ? error.message : 'Invalid or unavailable gift card',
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
      if (checkoutSession) {
        try {
          const updatedSession = await client.createCheckout(
            cart.id,
            buildCustomerData(),
            buildShippingData(),
            buildCheckoutMetadata(),
          )
          setCheckoutSession(updatedSession)
        } catch (error) {
          console.error('Error updating checkout session after releasing gift card:', error)
          setCheckoutError('Failed to update checkout session after releasing gift card')
        }
      }
    } catch (error) {
      console.error('Error releasing gift card:', error)
      setGiftCardError(
        error instanceof Error ? error.message : 'Failed to release gift card',
      )
    } finally {
      setGiftCardLoading(false)
    }
  }

  if (isLoading && !cart) {
    return <CheckoutLoading />
  }

  if (!cart || cart.items.length === 0) {
    return <CheckoutEmptyCart />
  }

  return (
    <>
      <BreadcrumbBar
        segments={[
          {
            name: 'Cart',
            href: '/cart',
          },
          {
            name: 'Checkout',
            href: '/checkout',
          },
        ]}
      />
      <div className="max-w-7xl mx-auto p-4 py-8 min-h-screen">
        <div className="flex flex-col lg:flex-row gap-8">
          <div className="flex-1 space-y-6">
            <div className="text-center lg:text-left">
              <h1 className="text-4xl font-bold tracking-tight mb-2">Checkout</h1>
              <p className="text-muted-foreground">Complete your order securely</p>
            </div>

            {checkoutError && (
              <Card className="border-destructive/50 bg-destructive/5">
                <CardContent className="p-4">
                  <p className="text-sm text-destructive">{checkoutError}</p>
                </CardContent>
              </Card>
            )}

            <CheckoutSteps currentStep={currentStep} />

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  {currentStep === 1 && (
                    <>
                      <MapPin className="w-5 h-5" />
                      <FancyTitle label="Contact Information" />
                    </>
                  )}
                  {currentStep === 2 && (
                    <>
                      <Truck className="w-5 h-5" />
                      <FancyTitle label="Shipping Method & Destination" />
                    </>
                  )}
                  {currentStep === 3 && (
                    <>
                      <CreditCard className="w-5 h-5" />
                      <FancyTitle label="Payment Details" />
                    </>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6 relative overflow-hidden min-h-[400px]">
                <div
                  className={`transition-all duration-500 ease-in-out ${
                    currentStep === 1
                      ? 'opacity-100 transform translate-x-0'
                      : 'opacity-0 transform -translate-x-4 pointer-events-none absolute inset-0'
                  }`}
                >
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
                        if (validateAllInfo()) setCurrentStep(2)
                      }}
                    />
                  )}
                </div>

                <div
                  className={`transition-all duration-500 ease-in-out ${
                    currentStep === 2
                      ? 'opacity-100 transform translate-x-0'
                      : currentStep > 2
                        ? 'opacity-0 transform -translate-x-4 pointer-events-none absolute inset-0'
                        : 'opacity-0 transform translate-x-4 pointer-events-none absolute inset-0'
                  }`}
                >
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
                      onInputChange={handleInputChange}
                      onAddressChange={handleAddressChange}
                      onBillingSameChange={(same) =>
                        setFormData((prev) => ({ ...prev, invoiceSameAsShipping: same }))
                      }
                      onBack={() => setCurrentStep(1)}
                      onNext={goToPayment}
                    />
                  )}
                </div>

                <div
                  className={`transition-all duration-500 ease-in-out ${
                    currentStep === 3
                      ? 'opacity-100 transform translate-x-0'
                      : 'opacity-0 transform translate-x-4 pointer-events-none absolute inset-0'
                  }`}
                >
                  {currentStep === 3 && (
                    <CheckoutPaymentForm
                      clientSecret={checkoutSession?.payment?.clientSecret ?? null}
                      zeroTotal={(checkoutSession?.totals?.total?.amount ?? -1) === 0}
                      paymentProcessing={paymentProcessing || loadingSession}
                      onBack={() => setCurrentStep(2)}
                      onPlaceOrder={handlePlaceOrder}
                    />
                  )}
                </div>
              </CardContent>
            </Card>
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

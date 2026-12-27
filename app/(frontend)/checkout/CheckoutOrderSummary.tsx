'use client'

import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { FancyTitle } from '@/components/fancy-title'
import { Separator } from '@/components/ui/separator'
import { Cart } from '@/lib/client/types'
import { formatCurrency } from '@/lib/formatCurrrency'
import { CheckCircle, Loader2, ShoppingBag } from 'lucide-react'
import dynamic from 'next/dynamic'
import Image from 'next/image'

// Dynamically import heavy components to reduce initial bundle size
const Button = dynamic(() => import('@/components/ui/button').then((mod) => mod.Button), {
  loading: () => <div className="h-10 bg-muted animate-pulse" />,
})
const FloatingLabelInput = dynamic(
  () => import('@/components/ui/floating-label-input').then((mod) => mod.FloatingLabelInput),
  {
    loading: () => <div className="h-12 bg-muted animate-pulse" />,
  },
)

interface CheckoutOrderSummaryProps {
  cart: Cart | null
  couponCode: string
  couponLoading: boolean
  couponError: string | null
  onCouponCodeChange: (value: string) => void
  onApplyCoupon: () => void
  onRemoveCoupon: (couponId: string) => void
  giftCardCode: string
  giftCardLoading: boolean
  giftCardError: string | null
  giftCardDisabled?: boolean
  onGiftCardCodeChange: (value: string) => void
  onApplyGiftCard: () => void
  onRemoveGiftCard: (code: string) => void
}

export const CheckoutOrderSummary = ({
  cart,
  couponCode,
  couponLoading,
  couponError,
  onCouponCodeChange,
  onApplyCoupon,
  onRemoveCoupon,
  giftCardCode,
  giftCardLoading,
  giftCardError,
  giftCardDisabled = false,
  onGiftCardCodeChange,
  onApplyGiftCard,
  onRemoveGiftCard,
}: CheckoutOrderSummaryProps) => {
  const { t } = useTranslation('checkout')
  const appliedCoupons =
    cart?.appliedCoupons?.filter((coupon) => coupon.sourceType !== 'GIFT_CARD') ?? []
  return (
    <div className="lg:w-96 min-w-0">
      <Card className="border-cta lg:sticky lg:top-16">
        <CardHeader className="p-4 sm:p-6 pb-3 sm:pb-4">
          <h2 className="flex items-center gap-2 text-lg sm:text-xl font-heading font-bold">
            <ShoppingBag className="w-5 h-5 shrink-0" />
            <FancyTitle label={t('summary.title')} className="whitespace-normal" />
          </h2>
        </CardHeader>
        <CardContent className="p-4 sm:p-6 pt-0 space-y-4">
          {/* Cart Items */}
          <div className="space-y-3">
            {cart?.items.map((item) => (
              <div key={item.id} className="flex items-center gap-3">
                <div className="w-12 h-12 shrink-0 bg-muted border border-border flex items-center justify-center">
                  {item.product.images?.[0] ? (
                    <Image
                      src={item.product.images[0].url}
                      alt={item.product.name}
                      width={48}
                      height={48}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <ShoppingBag className="w-6 h-6 text-muted-foreground" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{item.product.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {t('summary.qty')}: {item.quantity}
                  </p>
                </div>
                <p className="text-sm font-medium shrink-0">
                  {formatCurrency(item.totalPrice.amount, item.totalPrice.currencyCode)}
                </p>
              </div>
            ))}
          </div>

          <Separator />

          {/* Coupon Code Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-medium">{t('summary.haveCoupon')}</h4>
            </div>
            <div className="flex items-stretch gap-2">
              <div className="min-w-0 flex-1">
                <FloatingLabelInput
                  id="couponCode"
                  label={t('summary.couponCode')}
                  type="text"
                  value={couponCode}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    onCouponCodeChange(e.target.value)
                  }
                  placeholder={t('summary.couponPlaceholder')}
                  onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) =>
                    e.key === 'Enter' && onApplyCoupon()
                  }
                />
              </div>
              <Button
                type="button"
                onClick={onApplyCoupon}
                disabled={couponLoading || !couponCode.trim()}
                variant="outline"
                size="sm"
                className="h-12 shrink-0 px-4"
              >
                {couponLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : t('summary.apply')}
              </Button>
            </div>
            {couponError && <p className="text-sm text-destructive">{couponError}</p>}
            {appliedCoupons.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm font-medium">{t('summary.appliedCoupons')}</p>
                {appliedCoupons.map((coupon) => (
                  <div
                    key={coupon.id}
                    className="flex items-center justify-between bg-success/10 border border-success/10 p-2"
                  >
                    <div className="flex-1">
                      <p className="text-sm font-medium text-success">{coupon.couponCode}</p>
                      <p className="text-xs text-success">{coupon.description}</p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="text-sm font-medium text-success">
                        -
                        {formatCurrency(
                          coupon.discountAmount.amount,
                          coupon.discountAmount.currencyCode,
                        )}
                      </span>
                      <Button
                        onClick={() => onRemoveCoupon(coupon.id)}
                        disabled={couponLoading}
                        variant="ghost"
                        size="sm"
                        className="h-6 w-6 p-0 text-success hover:text-success hover:bg-success/10"
                      >
                        <span className="sr-only">{t('summary.removeCoupon')}</span>×
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Gift Card Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-medium">{t('summary.haveGiftCard')}</h4>
            </div>
            <div className="flex items-stretch gap-2">
              <div className="min-w-0 flex-1">
                <FloatingLabelInput
                  id="giftCardCode"
                  label={t('summary.giftCardCode')}
                  type="text"
                  value={giftCardCode}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    onGiftCardCodeChange(e.target.value)
                  }
                  placeholder={t('summary.giftCardPlaceholder')}
                  disabled={giftCardDisabled}
                  onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) =>
                    e.key === 'Enter' && onApplyGiftCard()
                  }
                />
              </div>
              <Button
                type="button"
                onClick={onApplyGiftCard}
                disabled={giftCardDisabled || giftCardLoading || !giftCardCode.trim()}
                variant="outline"
                size="sm"
                className="h-12 shrink-0 px-4"
              >
                {giftCardLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : t('summary.apply')}
              </Button>
            </div>
            {giftCardDisabled && (
              <p className="text-xs text-muted-foreground">{t('summary.giftCardBeforePayment')}</p>
            )}
            {giftCardError && <p className="text-sm text-destructive">{giftCardError}</p>}
            {cart?.bookedGiftCards && cart.bookedGiftCards.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm font-medium">{t('summary.appliedGiftCards')}</p>
                {cart.bookedGiftCards.map((giftCard) => (
                  <div
                    key={giftCard.code}
                    className="flex items-center justify-between bg-success/10 border border-success/10 p-2"
                  >
                    <div className="flex-1">
                      <p className="text-sm font-medium text-success">{giftCard.code}</p>
                      <p className="text-xs text-success">
                        {t('summary.giftCardReservedUntil', {
                          time: new Date(giftCard.bookingExpiresAt).toLocaleTimeString(),
                        })}
                      </p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="text-sm font-medium text-success">
                        -
                        {formatCurrency(
                          giftCard.bookedAmount.amount,
                          giftCard.bookedAmount.currencyCode,
                        )}
                      </span>
                      <Button
                        onClick={() => onRemoveGiftCard(giftCard.code)}
                        disabled={giftCardDisabled || giftCardLoading}
                        variant="ghost"
                        size="sm"
                        className="h-6 w-6 p-0 text-success hover:text-success hover:bg-success/10"
                      >
                        <span className="sr-only">{t('summary.removeGiftCard')}</span>×
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <Separator />

          {/* Order Totals */}
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>{t('summary.subtotal')}</span>
              <span>
                {formatCurrency(
                  cart?.totals?.subtotal?.amount || 0,
                  cart?.totals?.subtotal?.currencyCode || 'HUF',
                )}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span>{t('summary.shipping')}</span>
              <span>
                {cart?.totals?.shipping && cart.totals.shipping.amount > 0
                  ? formatCurrency(
                      cart.totals.shipping.amount,
                      cart.totals.shipping.currencyCode,
                    )
                  : t('shipping.free')}
              </span>
            </div>
            {cart?.totals?.tax && cart.totals.tax.amount > 0 && (
              <div className="flex justify-between text-sm">
                <span>{t('summary.tax')}</span>
                <span>{formatCurrency(cart.totals.tax.amount, cart.totals.tax.currencyCode)}</span>
              </div>
            )}
            {cart?.totals?.discount && cart.totals.discount.amount > 0 && (
              <div className="flex justify-between text-sm text-success">
                <span>{t('summary.discount')}</span>
                <span>
                  -{formatCurrency(cart.totals.discount.amount, cart.totals.discount.currencyCode)}
                </span>
              </div>
            )}
            <Separator />
            <div className="flex justify-between text-lg font-bold">
              <span>{t('summary.total')}</span>
              <span>
                {formatCurrency(
                  cart?.totals?.total?.amount || 0,
                  cart?.totals?.total?.currencyCode || 'HUF',
                )}
              </span>
            </div>
          </div>

          {/* Security Badge */}
          <div className="bg-success/10 border border-success/10 p-3">
            <div className="flex items-center space-x-2">
              <CheckCircle className="w-4 h-4 text-success" />
              <span className="text-sm text-success font-medium">{t('summary.secure')}</span>
            </div>
            <p className="text-xs text-success mt-1">{t('summary.secureNote')}</p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

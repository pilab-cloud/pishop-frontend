'use client'

import { useEffect, useRef, useState } from 'react'
import { Minus, Plus, ShoppingCart, Trash2, X } from 'lucide-react'
import Link from 'next/link'

import { BreadcrumbBar } from '@/components/products/breadcrumb-bar'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import Image from 'next/image'
import { cartToGaPayload, track } from '@/lib/analytics'
import { useConsentStore } from '@/lib/consent'
import { formatCurrency } from '@/lib/formatCurrrency'
import { useCartStore } from '@/store/cart-store'
import { client } from '@/lib/client'

function CouponForm() {
  // Calls the client directly (not the store's applyCoupon/removeCoupon,
  // which swallow errors into a shared `error` field that would otherwise
  // switch the whole cart page to its full-page error view for what should
  // be an inline validation message).
  const { cart, isLoading, refresh } = useCartStore()
  const [code, setCode] = useState('')
  const [couponError, setCouponError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const appliedCoupons = cart?.appliedCoupons || []

  const handleApply = async () => {
    if (!code.trim()) return
    setCouponError(null)
    setBusy(true)
    try {
      await client.applyCoupon(code.trim())
      track({
        name: 'apply_coupon',
        params: { coupon: code.trim(), success: true, location: 'cart' },
      })
      setCode('')
      await refresh()
    } catch (err) {
      track({
        name: 'apply_coupon',
        params: { coupon: code.trim(), success: false, location: 'cart' },
      })
      setCouponError(err instanceof Error ? err.message : 'Failed to apply coupon')
    } finally {
      setBusy(false)
    }
  }

  const handleRemove = async (couponId: string) => {
    setCouponError(null)
    setBusy(true)
    try {
      await client.removeCoupon(couponId)
      await refresh()
    } catch (err) {
      setCouponError(err instanceof Error ? err.message : 'Failed to remove coupon')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-3">
      {appliedCoupons.map((coupon) => (
        <div
          key={coupon.id}
          className="flex items-center justify-between border border-success/10 bg-success/10 px-3 py-2 text-sm text-success"
        >
          <span>Coupon &quot;{coupon.couponCode}&quot; applied</span>
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6 text-success hover:text-success"
            disabled={busy}
            onClick={() => handleRemove(coupon.id)}
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
      ))}
      <div className="flex gap-2">
        <Input
          type="text"
          placeholder="Coupon code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              handleApply()
            }
          }}
          disabled={busy}
        />
        <Button type="button" variant="outline" onClick={handleApply} disabled={busy}>
          Apply
        </Button>
      </div>
      {couponError && <p className="text-sm text-destructive">{couponError}</p>}
    </div>
  )
}

export function CartContent() {
  const { cart, isLoading, error, removeFromCart, updateItemQuantity, refresh, reset } =
    useCartStore()
  const analytics = useConsentStore((s) => s.choice?.analytics === true)
  const trackedCartIdRef = useRef<string | null>(null)

  useEffect(() => {
    if (!analytics) {
      trackedCartIdRef.current = null
      return
    }
    if (!cart || cart.items.length === 0) return
    if (trackedCartIdRef.current === cart.id) return
    trackedCartIdRef.current = cart.id
    track({
      name: 'view_cart',
      params: cartToGaPayload(cart),
    })
  }, [analytics, cart])

  const items = cart?.items || []
  const total = cart?.totals?.total || { amount: 0, currencyCode: 'HUF' }

  const handleQuantityChange = async (itemId: string, newQuantity: number) => {
    if (newQuantity < 1) {
      await removeFromCart(itemId)
    } else {
      await updateItemQuantity(itemId, newQuantity)
    }
  }

  const incrementQuantity = (itemId: string, currentQuantity: number) => {
    handleQuantityChange(itemId, currentQuantity + 1)
  }

  const decrementQuantity = (itemId: string, currentQuantity: number) => {
    handleQuantityChange(itemId, currentQuantity - 1)
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card className="max-w-md mx-auto">
          <CardContent className="p-6 text-center">
            <div className="text-destructive mb-4">
              <ShoppingCart className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p className="font-semibold">Error loading cart</p>
            </div>
            <p className="text-sm text-muted-foreground mb-4">{error}</p>
            <div className="flex gap-2 justify-center">
              <Button onClick={() => refresh()} variant="outline">
                Try Again
              </Button>
              <Button onClick={() => reset()} variant="destructive">
                Reset Cart
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (isLoading || !cart) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <ShoppingCart className="w-12 h-12 mx-auto mb-4 animate-pulse text-muted-foreground" />
            <p className="text-lg font-medium">Loading your cart...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <>
      <BreadcrumbBar
        segments={[
          {
            name: 'Cart',
            href: '/cart',
          },
        ]}
      />
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <div className="mb-8">
            <h1 className="text-3xl font-bold mb-2">Your Shopping Cart</h1>
            {items.length > 0 && (
              <p className="text-muted-foreground">
                {items.length} {items.length === 1 ? 'item' : 'items'} in your cart
              </p>
            )}
          </div>

          {items.length === 0 ? (
            <Card className="max-w-md mx-auto">
              <CardContent className="p-8 text-center">
                <ShoppingCart className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
                <CardTitle className="mb-2">Your cart is empty</CardTitle>
                <p className="text-muted-foreground mb-6">
                  Add some products to get started with your shopping.
                </p>
                <Button asChild>
                  <Link href="/">Continue Shopping</Link>
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-6">
              {/* Cart Items */}
              <div className="space-y-4">
                {items.map((item) => (
                  <Card key={item.id}>
                    <CardContent className="p-6">
                      <div className="flex flex-col sm:flex-row gap-4">
                        {/* Product Image */}
                        {item.product.images[0] && (
                          <div className="flex-shrink-0">
                            <Image
                              src={item.product.images[0].url}
                              alt={item.product.images[0].altText || item.product.name}
                              width={80}
                              height={80}
                              className="w-20 h-20 object-cover border border-border"
                            />
                          </div>
                        )}

                        {/* Product Details */}
                        <div className="flex-1 min-w-0">
                          <Link
                            href={`/product/${item.product.slug}`}
                            className="text-lg font-semibold hover:text-primary transition-colors"
                          >
                            {item.product.name}
                          </Link>
                          <p className="text-muted-foreground text-sm mt-1">
                            {formatCurrency(item.unitPrice.amount, item.unitPrice.currencyCode)}
                          </p>
                        </div>

                        {/* Quantity Controls */}
                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="icon"
                            onClick={() => decrementQuantity(item.id, item.quantity)}
                            disabled={isLoading}
                            aria-label="Decrease quantity"
                          >
                            <Minus className="w-4 h-4" />
                          </Button>
                          <Input
                            type="number"
                            min="1"
                            value={item.quantity}
                            onChange={(e) =>
                              handleQuantityChange(item.id, parseInt(e.target.value) || 1)
                            }
                            className="w-20 text-center"
                            disabled={isLoading}
                            aria-label="Quantity"
                          />
                          <Button
                            variant="outline"
                            size="icon"
                            onClick={() => incrementQuantity(item.id, item.quantity)}
                            disabled={isLoading}
                            aria-label="Increase quantity"
                          >
                            <Plus className="w-4 h-4" />
                          </Button>
                        </div>

                        {/* Total Price */}
                        <div className="text-right">
                          <p className="font-semibold">
                            {formatCurrency(item.totalPrice.amount, item.totalPrice.currencyCode)}
                          </p>
                        </div>

                        {/* Remove Button */}
                        <div className="flex items-start">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => removeFromCart(item.id)}
                            disabled={isLoading}
                            className="text-destructive hover:text-destructive hover:bg-destructive/10"
                            aria-label="Remove item"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* Cart Summary */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle>Cart Summary</CardTitle>
                  <Button onClick={() => refresh()} variant="ghost" size="sm" disabled={isLoading}>
                    Refresh
                  </Button>
                </CardHeader>
                <CardContent className="space-y-4">
                  <CouponForm />
                  <div className="flex justify-between text-sm">
                    <span>Subtotal ({items.length} items)</span>
                    <span>
                      {formatCurrency(
                        cart?.totals?.subtotal?.amount || 0,
                        cart?.totals?.subtotal?.currencyCode || 'HUF',
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Tax</span>
                    <span>
                      {formatCurrency(
                        cart?.totals?.tax?.amount || 0,
                        cart?.totals?.tax?.currencyCode || 'HUF',
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Shipping</span>
                    <span>
                      {formatCurrency(
                        cart?.totals?.shipping?.amount || 0,
                        cart?.totals?.shipping?.currencyCode || 'HUF',
                      )}
                    </span>
                  </div>
                  {!!cart?.totals?.discount?.amount && cart.totals.discount.amount > 0 && (
                    <div className="flex justify-between text-sm text-success">
                      <span>Discount</span>
                      <span>
                        -
                        {formatCurrency(
                          cart?.totals?.discount?.amount || 0,
                          cart?.totals?.discount?.currencyCode || 'HUF',
                        )}
                      </span>
                    </div>
                  )}
                  <div className="border-t pt-4">
                    <div className="flex justify-between text-lg font-semibold">
                      <span>Total</span>
                      <span>{formatCurrency(total.amount, total.currencyCode)}</span>
                    </div>
                  </div>
                </CardContent>
                <CardFooter>
                  <Button asChild className="w-full" size="lg">
                    <Link href="/checkout">Proceed to Checkout</Link>
                  </Button>
                </CardFooter>
              </Card>
            </div>
          )}
        </div>
      </div>
    </>
  )
}

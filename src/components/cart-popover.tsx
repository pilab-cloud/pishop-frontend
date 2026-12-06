'use client'

import { formatCurrency } from '@/lib/formatCurrrency'
import { useCartStore } from '@/store/cart-store'
import { Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { Button } from './ui/button'

export const CartPopover = () => {
  const { cart, updateItemQuantity, removeFromCart, isLoading } = useCartStore()

  const items = cart?.items || []
  const totals = cart?.totals || {
    subtotal: { amount: 0, currencyCode: 'HUF' },
    tax: { amount: 0, currencyCode: 'HUF' },
    shipping: { amount: 0, currencyCode: 'HUF' },
    discount: { amount: 0, currencyCode: 'HUF' },
    total: { amount: 0, currencyCode: 'HUF' },
    itemCount: 0,
  }

  const handleQuantityChange = (itemId: string, newQuantity: number) => {
    if (newQuantity <= 0) {
      removeFromCart(itemId)
    } else {
      updateItemQuantity(itemId, newQuantity)
    }
  }

  return (
    <div className="w-full max-h-[80vh] overflow-hidden bg-background p-5">
      {/* Content */}
      <div className="max-h-72 overflow-y-auto pr-2 custom-scrollbar">
        {items.length === 0 ? (
          <div className="py-6 text-center text-muted-foreground">
            <ShoppingBag className="h-12 w-12 mx-auto mb-3 opacity-30" />
            <p className="text-sm">Your cart is empty</p>
            <Link href="/collections">
              <Button variant="outline" size="sm" className="mt-3 text-xs">
                Start Shopping
              </Button>
            </Link>
          </div>
        ) : (
          <ul className="space-y-4 mb-4">
            {items.map((item) => (
              <li
                key={item.id}
                className="flex items-center gap-4 relative group pb-4 border-b border-border last:border-0 last:pb-0"
              >
                {/* Product Image */}
                <Link
                  href={`/product/${item.product.slug}`}
                  className="w-[90px] h-[90px] bg-muted flex-shrink-0 border border-border"
                >
                  {item.product.images[0] && (
                    <Image
                      src={item.product.images[0].url}
                      alt={item.product.name}
                      width={90}
                      height={90}
                      className="w-full h-full object-cover"
                    />
                  )}
                </Link>

                {/* Product Details */}
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] text-foreground font-medium truncate mb-1">
                    {item.product.name}
                  </p>
                  <p className="text-[13px] text-muted-foreground font-light">
                    {item.quantity} x{' '}
                    <span className="font-semibold text-foreground">
                      {formatCurrency(item.unitPrice.amount, item.unitPrice.currencyCode)}
                    </span>
                  </p>
                </div>

                {/* Delete button */}
                <button
                  className="text-muted-foreground hover:text-destructive transition-colors ml-2"
                  onClick={() => removeFromCart(item.id)}
                  disabled={isLoading}
                >
                  <Trash2 className="h-[14px] w-[14px]" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Totals & Actions */}
      {items.length > 0 && (
        <div className="pt-5 border-t border-border mt-2">
          <p className="flex justify-between items-center text-lg font-bold text-foreground mb-5">
            <span className="text-muted-foreground text-[13px] font-normal uppercase">
              Total cost
            </span>
            {formatCurrency(totals.total.amount, totals.total.currencyCode)}
          </p>

          <div className="flex flex-col">
            <Button asChild variant="outline" className="w-full">
              <Link href="/cart">View Cart</Link>
            </Button>
            <Button asChild className="w-full">
              <Link href="/checkout">Check out</Link>
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

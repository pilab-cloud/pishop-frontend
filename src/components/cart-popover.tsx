'use client'

import { formatCurrency } from '@/lib/formatCurrrency'
import { useCartStore } from '@/store/cart-store'
import { ShoppingBag, Trash2 } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from './ui/button'

function PopoverThumb({
  url,
  alt,
  href,
}: {
  url?: string
  alt: string
  href: string
}) {
  const [failed, setFailed] = useState(false)

  return (
    <Link
      href={href}
      className="flex size-[68px] shrink-0 items-center justify-center overflow-hidden border border-border bg-background p-1"
    >
      {url && !failed ? (
        <Image
          src={url}
          alt={alt}
          width={68}
          height={68}
          className="h-full w-full object-contain"
          onError={() => setFailed(true)}
        />
      ) : (
        <ShoppingBag className="size-5 text-muted-foreground" aria-hidden="true" />
      )}
    </Link>
  )
}

export const CartPopover = () => {
  const { t } = useTranslation('cart')
  const { cart, removeFromCart, isLoading } = useCartStore()

  const items = cart?.items || []
  const totals = cart?.totals || {
    subtotal: { amount: 0, currencyCode: 'HUF' },
    tax: { amount: 0, currencyCode: 'HUF' },
    shipping: { amount: 0, currencyCode: 'HUF' },
    discount: { amount: 0, currencyCode: 'HUF' },
    total: { amount: 0, currencyCode: 'HUF' },
    itemCount: 0,
  }

  return (
    <div className="max-h-[80vh] w-full overflow-hidden bg-background p-4">
      {/* Content */}
      <div className="custom-scrollbar max-h-72 overflow-y-auto pr-1">
        {items.length === 0 ? (
          <div className="py-6 text-center text-muted-foreground">
            <ShoppingBag className="mx-auto mb-3 h-12 w-12 opacity-30" aria-hidden="true" />
            <p className="text-sm">{t('emptyShort')}</p>
            <Button asChild variant="outline" size="sm" className="mt-3 text-xs">
              <Link href="/collections/all">{t('continueShopping')}</Link>
            </Button>
          </div>
        ) : (
          <ul className="mb-3 space-y-3">
            {items.map((item) => {
              const thumb = item.variant?.images?.[0] || item.product.images?.[0]
              return (
                <li
                  key={item.id}
                  className="group relative flex items-center gap-3 border-b border-border pb-3 last:border-0 last:pb-0"
                >
                  <PopoverThumb
                    url={thumb?.url}
                    alt={thumb?.altText || item.product.name}
                    href={`/product/${item.product.slug}`}
                  />

                  {/* Product Details */}
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/product/${item.product.slug}`}
                      className="mb-1 line-clamp-2 block text-[13px] font-medium leading-snug text-foreground transition-colors hover:text-primary"
                    >
                      {item.product.name}
                    </Link>
                    <p className="text-xs text-muted-foreground">
                      {item.quantity} ×{' '}
                      <span className="font-bold text-foreground">
                        {formatCurrency(item.unitPrice.amount, item.unitPrice.currencyCode)}
                      </span>
                    </p>
                  </div>

                  {/* Delete button */}
                  <button
                    type="button"
                    aria-label={t('removeItem')}
                    className="ml-1 inline-flex size-7 shrink-0 items-center justify-center text-muted-foreground transition-colors hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50"
                    onClick={() => removeFromCart(item.id)}
                    disabled={isLoading}
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      {/* Totals & Actions */}
      {items.length > 0 && (
        <div className="mt-2 border-t border-border pt-4">
          <p className="mb-4 flex items-center justify-between font-heading text-base font-bold text-foreground">
            <span className="text-xs font-semibold uppercase text-muted-foreground">
              {t('total')}
            </span>
            {formatCurrency(totals.total.amount, totals.total.currencyCode)}
          </p>

          <div className="flex flex-col gap-2">
            <Button asChild variant="outline" className="w-full">
              <Link href="/cart">{t('viewCart')}</Link>
            </Button>
            <Button asChild className="w-full">
              <Link href="/checkout">{t('checkout', { ns: 'common' })}</Link>
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

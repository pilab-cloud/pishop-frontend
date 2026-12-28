'use client'

import { cartToGaPayload, track } from '@/lib/analytics'
import { useCartStore } from '@/store/cart-store'
import { ShoppingCart } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { CartPopover } from './cart-popover'
import { MobileCartDrawer } from './cart/mobile-drawer'
import { AnimatedPopover } from './ui/animated-popover'
import { Badge } from './ui/badge'

interface CartIconProps {
  variant?: 'mobile' | 'desktop'
}

export const CartIcon = ({ variant = 'desktop' }: CartIconProps = {}) => {
  const { t } = useTranslation('layout')
  const { cart, isMobileDrawerOpen, setIsMobileDrawerOpen } = useCartStore()
  const [popoverOpen, setPopoverOpen] = useState(false)
  const itemCount = cart?.totals.itemCount || 0

  const handleClick = () => {
    // On mobile/tablet, open the drawer; on desktop, open the popover
    if (variant === 'mobile' || window.innerWidth < 1024) {
      setIsMobileDrawerOpen(true)
    }
  }

  if (variant === 'mobile') {
    return (
      <>
        <button
          type="button"
          onClick={handleClick}
          className="relative inline-flex size-10 items-center justify-center text-white transition-colors hover:bg-dana-gray hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          aria-label={t('header.openCart')}
        >
          <ShoppingCart className="size-5 stroke-[1.9]" aria-hidden="true" />
          {itemCount > 0 && (
            <Badge
              variant="destructive"
              className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 py-0 text-[10px] font-bold leading-none"
            >
              {itemCount > 99 ? '99+' : itemCount}
            </Badge>
          )}
        </button>
        <MobileCartDrawer
          isOpen={isMobileDrawerOpen}
          onClose={() => setIsMobileDrawerOpen(false)}
        />
      </>
    )
  }

  // Desktop variant - use popover
  const trigger = (
    <button
      type="button"
      className="relative inline-flex size-9 items-center justify-center text-white transition-colors hover:bg-dana-gray hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      aria-label={t('header.openCart')}
    >
      <ShoppingCart className="size-5 stroke-[1.9]" aria-hidden="true" />
      {itemCount > 0 && (
        <Badge
          variant="destructive"
          className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 py-0 text-[10px] font-bold leading-none"
        >
          {itemCount > 99 ? '99+' : itemCount}
        </Badge>
      )}
    </button>
  )

  const handlePopoverOpenChange = (open: boolean) => {
    setPopoverOpen(open)
    if (open && cart && cart.items.length > 0) {
      track({
        name: 'view_cart',
        params: cartToGaPayload(cart),
      })
    }
  }

  return (
    <AnimatedPopover
      trigger={trigger}
      open={popoverOpen}
      onOpenChange={handlePopoverOpenChange}
      sideOffset={4}
      className="w-80 rounded-none border border-border p-0 shadow-popover"
    >
      <CartPopover />
    </AnimatedPopover>
  )
}

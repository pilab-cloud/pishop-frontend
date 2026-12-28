'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Heart, PackageSearch, ShoppingBag, User } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { cn } from '@/lib/utils'

export function AccountNav() {
  const { t } = useTranslation('layout')
  const pathname = usePathname()

  const items = [
    {
      href: '/account',
      label: t('accountMenu.profile', { defaultValue: 'Profile & Addresses' }),
      icon: User,
      active: pathname === '/account',
    },
    {
      href: '/account/orders',
      label: t('accountMenu.orders', { defaultValue: 'My Orders' }),
      icon: ShoppingBag,
      active: pathname === '/account/orders',
    },
    {
      href: '/wishlist',
      label: t('footer.wishlist', { defaultValue: 'Wish list' }),
      icon: Heart,
      active: pathname === '/wishlist',
    },
    {
      href: '/order-tracking',
      label: t('footer.orderTracking', { defaultValue: 'Order tracking' }),
      icon: PackageSearch,
      active: pathname === '/order-tracking',
    },
  ]

  return (
    <nav
      aria-label={t('footer.account', { defaultValue: 'My account' })}
      className="mb-6 border-b border-border overflow-x-auto no-scrollbar"
    >
      <ul className="flex items-center gap-1 min-w-max">
        {items.map((item) => {
          const Icon = item.icon
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                className={cn(
                  'inline-flex items-center gap-2 border-b-2 px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                  item.active
                    ? 'border-primary text-foreground font-semibold'
                    : 'border-transparent text-muted-foreground hover:text-foreground hover:border-border',
                )}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

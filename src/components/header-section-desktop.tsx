'use client'

import { BrandLogo } from '@/components/brand-logo'
import { storeConfig } from '@/config/store.config'
import { LocaleSwitcher } from '@/i18n/LocaleSwitcher'
import type { CategoryTreeNode } from '@/lib/client/types'
import { cn } from '@/lib/utils'
import { Header, Media } from '@/payload-types'
import { useWishlistStore } from '@/store/wishlist-store'
import { Heart, MapPin, Package, ShieldCheck, ShoppingCart, User } from 'lucide-react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { FaFacebook, FaInstagram } from 'react-icons/fa'
import { SiX } from 'react-icons/si'
import { HeaderSearchForm } from './header-search-form'
import { MegaMenu } from './mega-menu'

// Dynamically import heavy components to reduce initial bundle size
const AuthPopover = dynamic(
  () => import('./auth/auth-section-top').then((mod) => ({ default: mod.AuthSectionTop })),
  {
    ssr: false,
    loading: () => (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-dana-on-dark-muted">
        <User className="size-3.5" aria-hidden="true" />
      </span>
    ),
  },
)
const CartIcon = dynamic(() => import('./cart-icon').then((mod) => ({ default: mod.CartIcon })), {
  ssr: false,
  loading: () => (
    <span className="inline-flex size-9 items-center justify-center text-white">
      <ShoppingCart className="size-5 animate-pulse" aria-hidden="true" />
    </span>
  ),
})

const TopRow = () => {
  const { t } = useTranslation('layout')
  return (
    <div className="hidden border-b border-dana-gray/50 bg-dana-darker lg:block">
      <div className="mx-auto flex h-8 max-w-[1280px] flex-row items-center justify-between px-5 text-xs">
        <ul className="flex flex-row items-center gap-3 text-dana-on-dark-muted">
          <li>
            <Link
              href="/account"
              aria-label="Facebook"
              className="transition-colors hover:text-primary"
            >
              <FaFacebook className="size-3.5" />
            </Link>
          </li>
          <li>
            <Link
              href="/account"
              aria-label="Instagram"
              className="transition-colors hover:text-primary"
            >
              <FaInstagram className="size-3.5" />
            </Link>
          </li>
          <li>
            <Link href="/account" aria-label="X" className="transition-colors hover:text-primary">
              <SiX className="size-3" />
            </Link>
          </li>
        </ul>

        <div className="flex items-center gap-5 font-medium text-dana-on-dark">
          <Link
            href="/about"
            className="inline-flex items-center gap-1.5 transition-colors hover:text-primary"
          >
            <ShieldCheck className="size-3.5 text-primary" aria-hidden="true" />
            <span>{t('header.guarantee')}</span>
          </Link>
          <Link
            href="/contact"
            className="inline-flex items-center gap-1.5 transition-colors hover:text-primary"
          >
            <MapPin className="size-3.5 text-primary" aria-hidden="true" />
            <span>{t('header.storeLocation')}</span>
          </Link>
          <span className="font-heading text-[11px] font-semibold uppercase tracking-wider text-dana-on-dark-muted">
            {storeConfig.defaultCurrency}
          </span>
          <LocaleSwitcher className="bg-transparent font-heading text-[11px] font-semibold uppercase text-dana-on-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary" />
          <AuthPopover />
        </div>
      </div>
    </div>
  )
}

interface HeaderSectionDesktopProps {
  headerData: Header
  categories: any[]
  collections: any[]
  logo: Media
  navItems: any[]
  categoryTree: CategoryTreeNode[]
}

export const HeaderSectionDesktop = ({
  categories,
  logo,
  navItems,
  categoryTree,
}: HeaderSectionDesktopProps) => {
  const { t } = useTranslation('layout')
  const pathname = usePathname()
  const wishlistCount = useWishlistStore((s) => s.productIds.length)
  const wishlistHydrated = useWishlistStore((s) => s.hydrated)
  const hydrateWishlist = useWishlistStore((s) => s.hydrate)

  useEffect(() => {
    if (!wishlistHydrated) hydrateWishlist()
  }, [wishlistHydrated, hydrateWishlist])

  return (
    <>
      {/* Desktop Dense Top Utility Row */}
      <TopRow />

      {/* Desktop Dense Main Header Bar */}
      <div className="mx-auto hidden h-14 max-w-[1280px] flex-row items-center justify-between gap-6 px-5 lg:flex xl:gap-10">
        <Link
          href="/"
          className="my-auto shrink-0 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          aria-label="PiShop"
        >
          <BrandLogo logo={logo} size="md" priority />
        </Link>

        <nav className="flex flex-1 flex-row items-center gap-5 font-heading font-bold uppercase xl:gap-7">
          {navItems.map((item) => {
            const href = item.link.url || '/'
            const isActive = pathname === href
            return (
              <Link
                key={item.id}
                href={href}
                className={cn(
                  'whitespace-nowrap text-xs tracking-wide transition-colors hover:text-primary xl:text-sm',
                  isActive ? 'text-primary' : 'text-white',
                )}
              >
                {item.link.label}
              </Link>
            )
          })}
        </nav>

        {/* Dense Search Pill */}
        <div className="flex h-9 max-w-[400px] flex-1 flex-row items-center overflow-hidden rounded-full bg-background text-foreground xl:max-w-[480px]">
          <HeaderSearchForm
            categories={categories}
            selectClassName="h-full max-w-[120px] shrink-0 truncate border-r border-border bg-transparent pl-4 pr-2 text-xs font-medium text-foreground focus:outline-none"
            inputClassName="h-full min-w-0 flex-1 bg-transparent px-3.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
            buttonClassName="inline-flex h-full shrink-0 items-center justify-center px-3.5 text-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
          />
        </div>
      </div>

      {/* Desktop Dense Category Row */}
      <div className="hidden border-t border-dana-gray/60 bg-dana-darker text-white lg:block">
        <div className="mx-auto flex h-10 max-w-[1280px] flex-row items-center justify-between px-5 uppercase">
          <div className="min-w-0 flex-1">
            <MegaMenu categoryTree={categoryTree} />
          </div>

          <ul className="flex shrink-0 flex-row items-center gap-1.5">
            <li>
              <Link
                href="/order-tracking"
                aria-label={t('footer.orderTracking')}
                title={t('footer.orderTracking')}
                className="inline-flex size-9 items-center justify-center text-white transition-colors hover:bg-dana-gray hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <Package className="size-5 stroke-[1.9]" aria-hidden="true" />
              </Link>
            </li>
            <li>
              <Link
                href="/wishlist"
                aria-label={t('footer.wishlist')}
                title={t('footer.wishlist')}
                className="relative inline-flex size-9 items-center justify-center text-white transition-colors hover:bg-dana-gray hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <Heart className="size-5 stroke-[1.9]" aria-hidden="true" />
                {wishlistCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold leading-none text-primary-foreground">
                    {wishlistCount > 99 ? '99+' : wishlistCount}
                  </span>
                )}
              </Link>
            </li>
            <li>
              <CartIcon variant="desktop" />
            </li>
          </ul>
        </div>
      </div>
    </>
  )
}

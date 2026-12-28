'use client'

import { BrandLogo } from '@/components/brand-logo'
import { LocaleSwitcher } from '@/i18n/LocaleSwitcher'
import type { CategoryTreeNode } from '@/lib/client/types'
import { cn } from '@/lib/utils'
import { Header, Media } from '@/payload-types'
import { useWishlistStore } from '@/store/wishlist-store'
import { ChevronDown, Heart, Menu, Package, Search, ShoppingBag, User, X } from 'lucide-react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { CMSLink } from './Link'
import { HeaderSearchForm } from './header-search-form'

// Dynamically import heavy components to reduce initial bundle size
const AuthPopover = dynamic(
  () => import('./auth/auth-section-top').then((mod) => ({ default: mod.AuthSectionTop })),
  {
    ssr: false,
    loading: () => <div className="size-10 shrink-0" />,
  },
)

const CartIcon = dynamic(() => import('./cart-icon').then((mod) => ({ default: mod.CartIcon })), {
  ssr: false,
  loading: () => <div className="size-10 shrink-0" />,
})

interface HeaderSectionMobileProps {
  headerData: Header
  categories: any[]
  collections: any[]
  logo: Media
  navItems: any[]
  categoryTree: CategoryTreeNode[]
}

export const HeaderSectionMobile = ({
  categories,
  collections,
  logo,
  navItems,
  categoryTree,
}: HeaderSectionMobileProps) => {
  const { t } = useTranslation('layout')
  const pathname = usePathname()
  const [prevPathname, setPrevPathname] = useState(pathname)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [isSearchOpen, setIsSearchOpen] = useState(false)

  const wishlistCount = useWishlistStore((s) => s.productIds.length)
  const wishlistHydrated = useWishlistStore((s) => s.hydrated)
  const hydrateWishlist = useWishlistStore((s) => s.hydrate)

  useEffect(() => {
    if (!wishlistHydrated) hydrateWishlist()
  }, [wishlistHydrated, hydrateWishlist])

  // Auto-close drawers when navigating to a new route
  if (pathname !== prevPathname) {
    setPrevPathname(pathname)
    setIsMobileMenuOpen(false)
    setIsSearchOpen(false)
  }

  // Close mobile menu and search on ESC key press
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (isMobileMenuOpen) setIsMobileMenuOpen(false)
        if (isSearchOpen) setIsSearchOpen(false)
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isMobileMenuOpen, isSearchOpen])

  // Lock body scroll while the mobile drawer is open
  useEffect(() => {
    if (!isMobileMenuOpen) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [isMobileMenuOpen])

  const closeMenu = () => setIsMobileMenuOpen(false)

  const quickLinks =
    categoryTree.length > 0
      ? [
          { href: '/collections/all', label: t('header.allProducts') },
          ...categoryTree.map((node) => ({
            href: `/collections/${node.category.slug}`,
            label: node.category.name,
          })),
        ]
      : navItems
          .filter((item) => item?.link?.label)
          .map((item) => ({
            href: item.link.url || '/',
            label: item.link.label as string,
          }))

  return (
    <>
      {/* Dense Mobile / Tablet Main Header Bar */}
      <div
        id="mobile-header"
        className="flex h-12 w-full flex-row items-center justify-between gap-2 px-2 sm:px-4 md:h-14 lg:hidden"
      >
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
          <button
            type="button"
            aria-label={isMobileMenuOpen ? t('header.closeMenu') : t('header.openMenu')}
            aria-expanded={isMobileMenuOpen}
            onClick={() => setIsMobileMenuOpen((open) => !open)}
            className={cn(
              'inline-flex size-10 items-center justify-center text-white transition-colors hover:bg-dana-gray hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
              isMobileMenuOpen && 'bg-dana-gray text-primary',
            )}
          >
            {isMobileMenuOpen ? (
              <X className="size-5 stroke-[1.9]" aria-hidden="true" />
            ) : (
              <Menu className="size-5 stroke-[1.9]" aria-hidden="true" />
            )}
          </button>
          <Link
            href="/"
            className="flex shrink-0 items-center py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            aria-label="PiShop"
          >
            <BrandLogo logo={logo} size="sm" priority />
          </Link>
        </div>

        {/* Tablet inline search bar (768px - 1023px) */}
        <div className="hidden h-9 max-w-md flex-1 items-center overflow-hidden rounded-full bg-background text-foreground md:flex">
          <HeaderSearchForm
            categories={categories}
            selectClassName="h-full max-w-[110px] shrink-0 truncate border-r border-border bg-transparent pl-3.5 pr-2 text-xs font-medium text-foreground focus:outline-none"
            inputClassName="h-full min-w-0 flex-1 bg-transparent px-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
            buttonClassName="inline-flex h-full shrink-0 items-center justify-center px-3.5 text-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
          />
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            aria-label={t('header.toggleSearch')}
            aria-expanded={isSearchOpen}
            onClick={() => setIsSearchOpen((open) => !open)}
            className={cn(
              'inline-flex size-10 items-center justify-center text-white transition-colors hover:bg-dana-gray hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary md:hidden',
              isSearchOpen && 'bg-dana-gray text-primary',
            )}
          >
            <Search className="size-5 stroke-[1.9]" aria-hidden="true" />
          </button>

          <Link
            href="/wishlist"
            aria-label={t('footer.wishlist')}
            className="relative inline-flex size-10 items-center justify-center text-white transition-colors hover:bg-dana-gray hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Heart className="size-5 stroke-[1.9]" aria-hidden="true" />
            {wishlistCount > 0 && (
              <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold leading-none text-primary-foreground">
                {wishlistCount > 99 ? '99+' : wishlistCount}
              </span>
            )}
          </Link>

          <AuthPopover compact />
          <CartIcon variant="mobile" />
        </div>
      </div>

      {/* Expandable Mobile Search Bar (<768px) */}
      {isSearchOpen && (
        <div
          className="border-t border-dana-gray/70 bg-dana-darker px-3 py-2 md:hidden"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex h-10 w-full min-w-0 flex-row items-center overflow-hidden rounded-full border border-dana-gray bg-background text-foreground">
            <HeaderSearchForm
              categories={categories}
              selectClassName="h-full max-w-[104px] shrink-0 truncate border-r border-border bg-transparent pl-3 pr-1.5 text-xs font-medium text-foreground focus:outline-none"
              inputClassName="h-full min-w-0 flex-1 bg-transparent px-3 text-base text-foreground placeholder:text-muted-foreground focus:outline-none"
              buttonClassName="inline-flex h-full shrink-0 items-center justify-center px-3.5 text-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
              onSubmitted={() => setIsSearchOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Dense Horizontal Category Quick-Nav Strip (<1024px) */}
      {quickLinks.length > 0 && (
        <nav
          aria-label={t('header.categories')}
          className="border-t border-dana-gray/60 bg-dana-darker lg:hidden"
        >
          <ul className="no-scrollbar flex h-9 items-center gap-1 overflow-x-auto px-2.5 sm:px-4">
            {quickLinks.map((item) => {
              const isActive = pathname === item.href
              return (
                <li key={item.href} className="shrink-0">
                  <Link
                    href={item.href}
                    className={cn(
                      'inline-flex h-9 items-center whitespace-nowrap border-b-2 px-2.5 font-heading text-[11px] font-bold uppercase tracking-wide transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary',
                      isActive
                        ? 'border-primary text-primary'
                        : 'border-transparent text-dana-on-dark hover:text-primary',
                    )}
                  >
                    {item.label}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>
      )}

      {/* Mobile / Tablet Menu Drawer */}
      {isMobileMenuOpen && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 z-50 bg-black/60 lg:hidden"
            onClick={closeMenu}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t('header.menu')}
            className="fixed inset-y-0 left-0 z-[60] flex w-80 max-w-[85vw] flex-col bg-background text-foreground shadow-popover lg:hidden"
          >
            {/* Drawer Header */}
            <div className="flex h-12 shrink-0 items-center justify-between border-b border-dana-gray bg-dana-dark px-3 text-white">
              <div className="flex items-center gap-2.5">
                <BrandLogo logo={logo} size="sm" />
                <span className="border-l border-dana-gray pl-2.5 font-heading text-xs font-semibold uppercase tracking-wider text-dana-on-dark-muted">
                  {t('header.menu')}
                </span>
              </div>
              <button
                type="button"
                aria-label={t('header.closeMenu')}
                onClick={closeMenu}
                className="inline-flex size-10 items-center justify-center text-dana-on-dark transition-colors hover:bg-dana-gray hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <X className="size-5 stroke-[1.9]" aria-hidden="true" />
              </button>
            </div>

            {/* Scrollable Drawer Content */}
            <nav className="flex-1 overflow-y-auto">
              <ul className="flex w-full flex-col">
                {/* Dynamic Categories from the storefront API */}
                {categoryTree.map((node) => (
                  <MobileCategoryNode key={node.category.id} node={node} onNavigate={closeMenu} />
                ))}

                {/* Dynamic Collections from Payload */}
                {collections && collections.length > 0 && (
                  <li className="border-b border-border">
                    <MobileAccordionItem title={t('header.collections')}>
                      <ul className="divide-y divide-border/60">
                        {collections.map((collection) => (
                          <li key={collection?.id}>
                            <Link
                              href={`/collections/${collection.collection}`}
                              className="block w-full py-2.5 pl-6 pr-4 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                              onClick={closeMenu}
                            >
                              {collection.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </MobileAccordionItem>
                  </li>
                )}

                {/* Dynamic Nav Items */}
                {navItems.map(({ link }, i) => (
                  <li key={i} className="border-b border-border">
                    <CMSLink
                      className="block w-full px-4 py-3 font-heading text-[13px] font-semibold uppercase tracking-wide text-foreground transition-colors hover:bg-muted hover:text-primary"
                      {...link}
                      appearance="inline"
                      onClick={closeMenu}
                    />
                  </li>
                ))}
              </ul>
            </nav>

            {/* Drawer Footer */}
            <div className="flex shrink-0 flex-col gap-2.5 border-t border-border bg-muted px-4 py-3 text-xs text-muted-foreground">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <Link
                  href="/account"
                  onClick={closeMenu}
                  className="inline-flex items-center gap-1.5 font-medium text-foreground transition-colors hover:text-primary"
                >
                  <User className="size-3.5" aria-hidden="true" />
                  <span>{t('footer.account')}</span>
                </Link>
                <Link
                  href="/account/orders"
                  onClick={closeMenu}
                  className="inline-flex items-center gap-1.5 font-medium text-foreground transition-colors hover:text-primary"
                >
                  <ShoppingBag className="size-3.5" aria-hidden="true" />
                  <span>{t('accountMenu.orders', { defaultValue: 'My Orders' })}</span>
                </Link>
              </div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-4">
                  <Link
                    href="/wishlist"
                    onClick={closeMenu}
                    className="inline-flex items-center gap-1.5 font-medium text-foreground transition-colors hover:text-primary"
                  >
                    <Heart className="size-3.5" aria-hidden="true" />
                    <span>{t('footer.wishlist')}</span>
                    {wishlistCount > 0 && (
                      <span className="rounded-full bg-cta px-1.5 py-0.5 text-[10px] font-bold text-cta-foreground">
                        {wishlistCount}
                      </span>
                    )}
                  </Link>
                  <Link
                    href="/order-tracking"
                    onClick={closeMenu}
                    className="inline-flex items-center gap-1.5 font-medium text-foreground transition-colors hover:text-primary"
                  >
                    <Package className="size-3.5" aria-hidden="true" />
                    <span>{t('footer.orderTracking')}</span>
                  </Link>
                </div>
                <LocaleSwitcher className="border border-border bg-background px-2 py-1 font-heading text-xs font-semibold text-foreground" />
              </div>
            </div>
          </div>
        </>
      )}
    </>
  )
}

// Recursive category entry for the mobile drawer, driven by the storefront
// category tree instead of hardcoded demo items.
const MobileCategoryNode = ({
  node,
  depth = 0,
  onNavigate,
}: {
  node: CategoryTreeNode
  depth?: number
  onNavigate: () => void
}) => {
  const { t } = useTranslation('layout')
  const { category, children } = node
  const hasChildren = Boolean(children && children.length > 0)

  if (!hasChildren) {
    return (
      <li className={depth === 0 ? 'border-b border-border' : 'border-b border-border/60 last:border-b-0'}>
        <Link
          href={`/collections/${category.slug}`}
          onClick={onNavigate}
          className={
            depth === 0
              ? 'block w-full px-4 py-3 font-heading text-[13px] font-semibold uppercase tracking-wide text-foreground transition-colors hover:bg-muted hover:text-primary'
              : 'block w-full py-2.5 pl-8 pr-4 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground'
          }
        >
          {category.name}
        </Link>
      </li>
    )
  }

  return (
    <li className="border-b border-border last:border-b-0">
      <MobileAccordionItem title={category.name} isSubLevel={depth > 0}>
        <ul className="divide-y divide-border/60">
          <li>
            <Link
              href={`/collections/${category.slug}`}
              onClick={onNavigate}
              className={cn(
                'block w-full py-2.5 pr-4 text-sm font-semibold text-foreground transition-colors hover:bg-muted',
                depth === 0 ? 'pl-6' : 'pl-8',
              )}
            >
              {t('header.allCategory', { name: category.name })}
            </Link>
          </li>
          {children!.map((child) => (
            <MobileCategoryNode
              key={child.category.id}
              node={child}
              depth={depth + 1}
              onNavigate={onNavigate}
            />
          ))}
        </ul>
      </MobileAccordionItem>
    </li>
  )
}

// Local helper component for accordion behavior
const MobileAccordionItem = ({
  title,
  children,
  isSubLevel = false,
}: {
  title: string
  children: React.ReactNode
  isSubLevel?: boolean
}) => {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <div className="w-full">
      <button
        type="button"
        aria-expanded={isOpen}
        className={cn(
          'flex w-full items-center justify-between text-left transition-colors hover:bg-muted',
          isSubLevel
            ? 'py-2.5 pl-6 pr-4 text-sm font-normal text-foreground'
            : 'px-4 py-3 font-heading text-[13px] font-semibold uppercase tracking-wide text-foreground',
        )}
        onClick={() => setIsOpen((open) => !open)}
      >
        <span>{title}</span>
        <ChevronDown
          className={cn(
            'size-4 shrink-0 text-muted-foreground transition-transform duration-200',
            isOpen && 'rotate-180',
          )}
          aria-hidden="true"
        />
      </button>
      <div
        className={cn(
          'grid transition-[grid-template-rows,opacity] duration-200 ease-out',
          isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
        )}
      >
        <div className="overflow-hidden bg-muted/50">{children}</div>
      </div>
    </div>
  )
}

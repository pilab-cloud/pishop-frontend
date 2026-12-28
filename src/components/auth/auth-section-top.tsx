'use client'

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  ChevronRight,
  Heart,
  LogOut,
  MapPin,
  Package,
  PackageSearch,
  ShoppingBag,
  User,
  X,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { cn } from '@/lib/utils'
import { useAuthStore } from '@/store/auth-store'
import { useAddressesStore } from '@/store/addresses-store'
import { AnimatedPopover } from '../ui/animated-popover'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs'
import { LoginForm } from './LoginForm'
import { SignupForm } from './SignupForm'
import { handleLogout } from './auth-handlers'

export const AuthSectionTop = ({ compact = false }: { compact?: boolean }) => {
  const { t } = useTranslation('layout')
  const pathname = usePathname()
  const router = useRouter()
  const [prevPathname, setPrevPathname] = useState(pathname)
  const [activeTab, setActiveTab] = useState<'login' | 'signup'>('login')
  const [open, setOpen] = useState(false)
  const { user, hydrated, hydrate, clear } = useAuthStore()
  const clearAddresses = useAddressesStore((s) => s.clear)

  useEffect(() => {
    if (!hydrated) hydrate()
  }, [hydrated, hydrate])

  // Auto-close popup/drawer when navigating to another page
  if (pathname !== prevPathname) {
    setPrevPathname(pathname)
    if (open) setOpen(false)
  }

  // Close mobile drawer on Escape
  useEffect(() => {
    if (!compact || !open) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [compact, open])

  // Lock body scroll while the mobile account drawer is open
  useEffect(() => {
    if (!compact || !open) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [compact, open])

  const onLogout = async () => {
    await handleLogout()
    clear()
    clearAddresses()
    setOpen(false)
    router.refresh()
  }

  const displayName = user
    ? [user.firstName, user.lastName].filter(Boolean).join(' ').trim() || user.email
    : ''

  const accountLinks = [
    {
      href: '/account',
      label: t('accountMenu.profile', { defaultValue: 'My Profile' }),
      icon: User,
    },
    {
      href: '/account/orders',
      label: t('accountMenu.orders', { defaultValue: 'My Orders' }),
      icon: ShoppingBag,
    },
    {
      href: '/account#addresses',
      label: t('accountMenu.addresses', { defaultValue: 'Billing & Shipping Addresses' }),
      icon: MapPin,
    },
    {
      href: '/account#pickup-points',
      label: t('accountMenu.pickupPoints', { defaultValue: 'Saved Pickup Points' }),
      icon: Package,
    },
    {
      href: '/wishlist',
      label: t('footer.wishlist', { defaultValue: 'Wish list' }),
      icon: Heart,
    },
    {
      href: '/order-tracking',
      label: t('footer.orderTracking', { defaultValue: 'Order tracking' }),
      icon: PackageSearch,
    },
  ]

  const renderSignedInContent = (isMobileDrawer: boolean) => (
    <div className={cn('flex flex-col', isMobileDrawer ? 'h-full' : '')}>
      <div className="border-b border-border bg-muted/40 px-4 py-3.5">
        <div className="flex items-center gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground font-heading text-sm font-bold uppercase">
            {(user?.firstName?.[0] || user?.email?.[0] || 'U').toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-foreground">{displayName}</p>
            <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
          </div>
        </div>
      </div>

      <nav
        aria-label={t('footer.account', { defaultValue: 'My account' })}
        className={cn('divide-y divide-border/60', isMobileDrawer && 'flex-1 overflow-y-auto')}
      >
        {accountLinks.map((item) => {
          const Icon = item.icon
          const isActive =
            item.href === '/account'
              ? pathname === '/account'
              : !item.href.includes('#') && pathname === item.href
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className={cn(
                'flex items-center justify-between gap-3 px-4 py-3 text-sm transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary',
                isActive ? 'bg-muted/60 font-semibold text-foreground' : 'text-foreground',
              )}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </span>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            </Link>
          )
        })}
      </nav>

      <div className="border-t border-border p-4">
        <button
          type="button"
          onClick={onLogout}
          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-cta py-2.5 font-heading text-xs font-bold uppercase tracking-wide text-cta-foreground transition-colors hover:bg-cta-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          <LogOut className="size-4" aria-hidden="true" />
          <span>{t('accountMenu.logout', { defaultValue: 'Log out' })}</span>
        </button>
      </div>
    </div>
  )

  const renderAuthForms = () => (
    <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as 'login' | 'signup')}>
      <TabsList className="grid w-full grid-cols-2 rounded-none border-b border-border p-0 h-11">
        <TabsTrigger
          value="login"
          className="h-full rounded-none font-heading text-xs font-bold uppercase tracking-wide data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
        >
          {t('accountMenu.login', { defaultValue: 'Login' })}
        </TabsTrigger>
        <TabsTrigger
          value="signup"
          className="h-full rounded-none font-heading text-xs font-bold uppercase tracking-wide data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
        >
          {t('accountMenu.signup', { defaultValue: 'Sign Up' })}
        </TabsTrigger>
      </TabsList>

      <TabsContent value="login" className="mt-0">
        <LoginForm
          onSuccess={(loggedInUser) => {
            useAuthStore.getState().setUser(loggedInUser)
            setOpen(false)
          }}
        />
      </TabsContent>

      <TabsContent value="signup" className="mt-0">
        <SignupForm />
      </TabsContent>
    </Tabs>
  )

  // Mobile / Tablet: slide-over drawer so the user popup is always visible, scrollable, and never clipped
  if (compact) {
    return (
      <>
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          aria-label={
            user
              ? t('accountMenu.openAccount', {
                  email: user.email,
                  defaultValue: `Account: ${user.email}`,
                })
              : t('accountMenu.signInOrRegister', { defaultValue: 'Sign in or register' })
          }
          title={user ? user.email : t('accountMenu.signInOrRegister', { defaultValue: 'Sign in or register' })}
          className={cn(
            'relative inline-flex size-10 items-center justify-center text-white transition-colors hover:bg-dana-gray hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
            open && 'bg-dana-gray text-primary',
          )}
        >
          <User className="size-5 stroke-[1.9]" aria-hidden="true" />
          {user && (
            <span
              className="absolute right-1.5 top-1.5 size-2 rounded-full bg-primary ring-2 ring-dana-dark"
              aria-hidden="true"
            />
          )}
        </button>

        {open &&
          typeof document !== 'undefined' &&
          createPortal(
            <>
              <div
                className="fixed inset-0 z-50 bg-black/60 lg:hidden"
                onClick={() => setOpen(false)}
                aria-hidden="true"
              />
              <div
                role="dialog"
                aria-modal="true"
                aria-label={t('footer.account', { defaultValue: 'My account' })}
                className="fixed inset-y-0 right-0 z-[60] flex w-full max-w-sm flex-col bg-background text-foreground shadow-popover lg:hidden"
              >
                <div className="flex h-12 shrink-0 items-center justify-between border-b border-dana-gray bg-dana-darker px-4 text-white">
                  <div className="flex items-center gap-2">
                    <User className="size-4 text-primary" aria-hidden="true" />
                    <h2 className="font-heading text-sm font-bold uppercase tracking-wider text-white">
                      {user
                        ? t('footer.account', { defaultValue: 'My account' })
                        : t('accountMenu.signInOrRegister', { defaultValue: 'Sign in or register' })}
                    </h2>
                  </div>
                  <button
                    type="button"
                    aria-label={t('accountMenu.close', { defaultValue: 'Close account menu' })}
                    onClick={() => setOpen(false)}
                    className="inline-flex size-10 items-center justify-center text-white transition-colors hover:bg-dana-gray hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <X className="size-5 stroke-[1.9]" aria-hidden="true" />
                  </button>
                </div>

                <div className="min-h-0 flex-1 overflow-y-auto">
                  {user ? (
                    renderSignedInContent(true)
                  ) : (
                    <div className="flex flex-col">
                      {renderAuthForms()}
                      <div className="border-t border-border bg-muted/40 px-4 py-3 text-xs text-muted-foreground flex items-center justify-between">
                        <Link
                          href="/order-tracking"
                          onClick={() => setOpen(false)}
                          className="inline-flex items-center gap-1.5 font-medium text-foreground hover:text-primary"
                        >
                          <PackageSearch className="size-3.5" aria-hidden="true" />
                          <span>{t('footer.orderTracking', { defaultValue: 'Order tracking' })}</span>
                        </Link>
                        <Link
                          href="/signup"
                          onClick={() => setOpen(false)}
                          className="font-medium text-foreground underline underline-offset-4 hover:text-primary"
                        >
                          {t('accountMenu.createAccount', { defaultValue: 'Create account' })}
                        </Link>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </>,
            document.body,
          )}
      </>
    )
  }

  // Desktop popover
  if (user) {
    const trigger = (
      <button
        type="button"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-white transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        aria-label={t('accountMenu.openAccount', {
          email: user.email,
          defaultValue: `Account: ${user.email}`,
        })}
        title={user.email}
      >
        <User className="size-3.5" aria-hidden="true" />
        <span className="max-w-[140px] truncate">
          {t('accountMenu.greeting', {
            name: user.firstName || user.email,
            defaultValue: `Hi, ${user.firstName || user.email}`,
          })}
        </span>
      </button>
    )

    return (
      <AnimatedPopover
        trigger={trigger}
        className="w-64 border border-border p-0 shadow-popover"
        open={open}
        onOpenChange={setOpen}
      >
        {renderSignedInContent(false)}
      </AnimatedPopover>
    )
  }

  const trigger = (
    <button
      type="button"
      className="inline-flex items-center gap-1.5 text-xs font-medium text-white transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      aria-label={t('accountMenu.signInOrRegister', { defaultValue: 'Sign in or register' })}
    >
      <User className="size-3.5" aria-hidden="true" />
      <span>{t('accountMenu.signIn', { defaultValue: 'sign in' })}</span>
      <span className="text-dana-on-dark-muted">{t('accountMenu.or', { defaultValue: 'or' })}</span>
      <span>{t('accountMenu.register', { defaultValue: 'register' })}</span>
    </button>
  )

  return (
    <AnimatedPopover
      trigger={trigger}
      className="w-80 max-w-[calc(100vw-2rem)] border border-cta p-0 shadow-popover"
      open={open}
      onOpenChange={setOpen}
    >
      {renderAuthForms()}
    </AnimatedPopover>
  )
}

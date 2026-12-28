'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import {
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FileText,
  Loader2,
  Package,
  PackageSearch,
  RefreshCw,
  Search,
  ShoppingBag,
  User,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { FancyTitle } from '@/components/fancy-title'
import { OrderStatusTimeline } from '@/components/order/OrderStatusTimeline'
import { OrderSummaryCard } from '@/components/order/OrderSummaryCard'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { client } from '@/lib/client'
import type { Order } from '@/lib/client/types'
import { formatCurrency } from '@/lib/formatCurrrency'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/store/auth-store'
import { AccountNav } from '../AccountNav'

const PAGE_SIZE = 50

type StatusFilter = 'ALL' | 'ACTIVE' | 'DELIVERED' | 'CANCELLED'

function getStatusBadgeClass(status: string): string {
  const s = status.toUpperCase()
  if (s === 'DELIVERED' || s === 'PAID' || s === 'CONFIRMED') {
    return 'bg-success/10 text-success border-success/30'
  }
  if (
    s === 'CANCELLED' ||
    s === 'CANCEL_REQUESTED' ||
    s === 'PAYMENT_FAILED' ||
    s === 'REFUNDED' ||
    s === 'PARTIALLY_REFUNDED' ||
    s === 'RETURNED'
  ) {
    return 'bg-destructive/10 text-destructive border-destructive/30'
  }
  if (s === 'PROCESSING' || s === 'SHIPPED' || s === 'PARTIALLY_SHIPPED') {
    return 'bg-primary/20 text-foreground border-primary/50'
  }
  return 'bg-muted text-muted-foreground border-border'
}

function matchesStatusFilter(status: string, filter: StatusFilter): boolean {
  if (filter === 'ALL') return true
  const s = status.toUpperCase()
  if (filter === 'DELIVERED') return s === 'DELIVERED'
  if (filter === 'CANCELLED') {
    return [
      'CANCELLED',
      'CANCEL_REQUESTED',
      'REFUNDED',
      'PARTIALLY_REFUNDED',
      'REFUND_REQUESTED',
      'RETURNED',
      'RETURN_REQUESTED',
      'RETURN_IN_TRANSIT',
      'PAYMENT_FAILED',
    ].includes(s)
  }
  return !['DELIVERED', 'CANCELLED', 'REFUNDED', 'RETURNED', 'PAYMENT_FAILED'].includes(s)
}

function formatStatusLabel(status: string): string {
  return status.replace(/_/g, ' ')
}

export function AccountOrdersContent() {
  const { t } = useTranslation('layout')
  const searchParams = useSearchParams()
  const initialOrderParam = searchParams.get('order')
  const { user, hydrated, hydrate } = useAuthStore()

  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(false)
  const [loadedOnce, setLoadedOnce] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null)

  useEffect(() => {
    if (!hydrated) hydrate()
  }, [hydrated, hydrate])

  const loadOrders = useCallback(
    async (offset = 0, append = false) => {
      if (append) {
        setLoadingMore(true)
      } else {
        setLoading(true)
      }
      setError(null)
      try {
        const fetched = await client.getMyOrders(PAGE_SIZE, offset)
        setOrders((prev) => {
          if (!append) return fetched
          const existingIds = new Set(prev.map((o) => o.id))
          const next = fetched.filter((o) => !existingIds.has(o.id))
          return [...prev, ...next]
        })
        if (!append && initialOrderParam) {
          const match = fetched.find(
            (o) => o.id === initialOrderParam || o.orderNumber === initialOrderParam,
          )
          if (match) setExpandedOrderId(match.id)
        }
        setHasMore(fetched.length === PAGE_SIZE)
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : t('accountOrders.loadFailed', { defaultValue: 'Failed to load your orders.' }),
        )
      } finally {
        setLoadedOnce(true)
        setLoading(false)
        setLoadingMore(false)
      }
    },
    [initialOrderParam, t],
  )

  useEffect(() => {
    if (!hydrated || !user) return
    let cancelled = false
    const run = async () => {
      await Promise.resolve()
      if (!cancelled) {
        await loadOrders(0, false)
      }
    }
    void run()
    return () => {
      cancelled = true
    }
  }, [hydrated, user, loadOrders])

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return orders.filter((order) => {
      if (!matchesStatusFilter(order.status, statusFilter)) return false
      if (!q) return true
      if (order.orderNumber.toLowerCase().includes(q)) return true
      if (order.tracking?.trackingNumber?.toLowerCase().includes(q)) return true
      return order.items.some((item) => item.product.name.toLowerCase().includes(q))
    })
  }, [orders, statusFilter, searchQuery])

  if (!hydrated) {
    return (
      <div className="flex items-center justify-center py-24 text-muted-foreground">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        {t('accountOrders.loadingAccount', { defaultValue: 'Loading your account...' })}
      </div>
    )
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md py-16 text-center">
        <User className="mx-auto mb-4 h-10 w-10 text-muted-foreground" />
        <h1 className="mb-2 text-2xl font-bold">
          {t('accountOrders.signedOutTitle', { defaultValue: 'Sign in to view your orders' })}
        </h1>
        <p className="mb-6 text-sm text-muted-foreground">
          {t('accountOrders.signedOutSubtitle', {
            defaultValue:
              'Sign in to see your full order history, or look up a guest order using your order number.',
          })}
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Button asChild>
            <Link href="/login">{t('accountMenu.signIn', { defaultValue: 'Sign in' })}</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/order-tracking">
              <PackageSearch className="mr-2 h-4 w-4" />
              {t('footer.orderTracking', { defaultValue: 'Order tracking' })}
            </Link>
          </Button>
        </div>
      </div>
    )
  }

  const filterTabs: { id: StatusFilter; label: string }[] = [
    { id: 'ALL', label: t('accountOrders.filterAll', { defaultValue: 'All' }) },
    { id: 'ACTIVE', label: t('accountOrders.filterActive', { defaultValue: 'In progress' }) },
    { id: 'DELIVERED', label: t('accountOrders.filterDelivered', { defaultValue: 'Delivered' }) },
    {
      id: 'CANCELLED',
      label: t('accountOrders.filterCancelled', { defaultValue: 'Cancelled / Refunded' }),
    },
  ]

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            {t('accountOrders.title', { defaultValue: 'My orders' })}
          </h1>
          <p className="text-muted-foreground">
            {t('accountOrders.subtitle', {
              defaultValue: 'View and track all orders placed with your account',
            })}
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={loading}
          onClick={() => void loadOrders(0, false)}
        >
          <RefreshCw className={cn('mr-1.5 h-3.5 w-3.5', loading && 'animate-spin')} />
          {t('accountOrders.refresh', { defaultValue: 'Refresh' })}
        </Button>
      </div>

      <AccountNav />

      {/* Search & Status Filter Bar */}
      {orders.length > 0 && (
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {filterTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={cn(
                  'border px-3 py-1.5 text-xs font-medium transition-colors',
                  statusFilter === tab.id
                    ? 'border-cta bg-cta text-cta-foreground'
                    : 'border-border bg-background text-muted-foreground hover:text-foreground',
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('accountOrders.searchPlaceholder', {
                defaultValue: 'Search order # or product...',
              })}
              className="pl-9 h-9 text-sm"
            />
          </div>
        </div>
      )}

      {loading || !loadedOnce ? (
        <div className="flex items-center justify-center py-20 text-muted-foreground">
          <Loader2 className="mr-2 h-5 w-5 animate-spin" />
          {t('accountOrders.loadingOrders', { defaultValue: 'Loading your orders...' })}
        </div>
      ) : error ? (
        <Card>
          <CardContent className="py-10 text-center space-y-4">
            <p className="text-sm text-destructive">{error}</p>
            <Button type="button" variant="outline" onClick={() => void loadOrders(0, false)}>
              {t('accountOrders.retry', { defaultValue: 'Try again' })}
            </Button>
          </CardContent>
        </Card>
      ) : orders.length === 0 ? (
        <Card>
          <CardContent className="py-14 text-center space-y-4">
            <ShoppingBag className="mx-auto h-10 w-10 text-muted-foreground" />
            <div>
              <h2 className="text-lg font-semibold">
                {t('accountOrders.emptyTitle', { defaultValue: 'You have no orders yet' })}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {t('accountOrders.emptySubtitle', {
                  defaultValue:
                    'When you place an order, it will appear here with full status and delivery tracking.',
                })}
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Button asChild>
                <Link href="/collections/all">
                  {t('accountOrders.startShopping', { defaultValue: 'Browse products' })}
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/order-tracking">
                  <PackageSearch className="mr-2 h-4 w-4" />
                  {t('accountOrders.lookupByNumber', { defaultValue: 'Look up by order number' })}
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : filteredOrders.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center space-y-3">
            <Package className="mx-auto h-8 w-8 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              {t('accountOrders.noMatches', {
                defaultValue: 'No orders match your current filter.',
              })}
            </p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                setStatusFilter('ALL')
                setSearchQuery('')
              }}
            >
              {t('accountOrders.clearFilters', { defaultValue: 'Clear filters' })}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order) => {
            const isExpanded = expandedOrderId === order.id
            const totalItems = order.items.reduce((acc, it) => acc + it.quantity, 0)
            const previewItems = order.items.slice(0, 3)

            return (
              <Card key={order.id} className="overflow-hidden">
                <CardHeader className="p-4 sm:p-5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-heading text-base font-bold text-foreground">
                          <FancyTitle
                            label={`#${order.orderNumber}`}
                            className="whitespace-normal break-all"
                          />
                        </h2>
                        <Badge
                          variant="outline"
                          className={cn(
                            'rounded-none text-[11px] font-semibold uppercase',
                            getStatusBadgeClass(order.status),
                          )}
                        >
                          {formatStatusLabel(order.status)}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {new Date(order.createdAt).toLocaleDateString()} &middot;{' '}
                        {t('accountOrders.itemCount', {
                          count: totalItems,
                          defaultValue: `${totalItems} item(s)`,
                        })}
                        {order.shipping?.method?.name ? ` • ${order.shipping.method.name}` : ''}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-3 sm:justify-end">
                      <div className="text-left sm:text-right">
                        <p className="text-xs text-muted-foreground">
                          {t('accountOrders.total', { defaultValue: 'Total' })}
                        </p>
                        <p className="font-heading text-base font-bold text-foreground">
                          {formatCurrency(
                            order.totals.total.amount,
                            order.totals.total.currencyCode,
                          )}
                        </p>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        aria-expanded={isExpanded}
                        onClick={() => setExpandedOrderId(isExpanded ? null : order.id)}
                        className="shrink-0"
                      >
                        {isExpanded ? (
                          <>
                            {t('accountOrders.hideDetails', { defaultValue: 'Hide' })}
                            <ChevronUp className="ml-1 h-4 w-4" />
                          </>
                        ) : (
                          <>
                            {t('accountOrders.viewDetails', { defaultValue: 'Details' })}
                            <ChevronDown className="ml-1 h-4 w-4" />
                          </>
                        )}
                      </Button>
                    </div>
                  </div>

                  {/* Compact item preview strip when collapsed */}
                  {!isExpanded && order.items.length > 0 && (
                    <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-border pt-3">
                      <div className="flex items-center gap-2">
                        {previewItems.map((item) => {
                          const img = item.variant?.images?.[0] || item.product.images?.[0]
                          return img ? (
                            <Image
                              key={item.id}
                              src={img.url}
                              alt={img.altText || item.product.name}
                              width={40}
                              height={40}
                              className="h-10 w-10 border border-border object-contain bg-background p-0.5"
                            />
                          ) : (
                            <div
                              key={item.id}
                              className="flex h-10 w-10 items-center justify-center border border-border bg-muted text-muted-foreground"
                            >
                              <Package className="h-4 w-4" />
                            </div>
                          )
                        })}
                        {order.items.length > 3 && (
                          <span className="inline-flex h-10 items-center justify-center border border-border bg-muted px-2 text-xs font-medium text-muted-foreground">
                            +{order.items.length - 3}
                          </span>
                        )}
                      </div>
                      <p className="min-w-0 flex-1 truncate text-xs text-muted-foreground">
                        {order.items
                          .map((it) => `${it.quantity}× ${it.product.name}`)
                          .join(', ')}
                      </p>
                    </div>
                  )}
                </CardHeader>

                {isExpanded && (
                  <CardContent className="border-t border-border bg-muted/20 p-4 sm:p-5 space-y-5">
                    <OrderStatusTimeline order={order} />
                    <OrderSummaryCard order={order} />

                    {order.billing?.address && (
                      <Card>
                        <CardHeader className="p-4 sm:p-5">
                          <h3 className="text-base font-bold">
                            <FancyTitle
                              label={t('accountOrders.billingDetails', {
                                defaultValue: 'Billing Details',
                              })}
                            />
                          </h3>
                        </CardHeader>
                        <CardContent className="p-4 sm:p-5 pt-0 text-sm space-y-1">
                          <p className="font-medium text-foreground">
                            {`${order.billing.address.firstName} ${order.billing.address.lastName}`.trim()}
                          </p>
                          {(order.billing.company || order.billing.address.company) && (
                            <p className="text-foreground">
                              {order.billing.company || order.billing.address.company}
                            </p>
                          )}
                          {order.billing.taxId && (
                            <p className="text-xs text-muted-foreground">
                              {t('accountAddresses.taxIdShort', { defaultValue: 'VAT' })}:{' '}
                              {order.billing.taxId}
                            </p>
                          )}
                          <p className="text-muted-foreground">
                            {order.billing.address.address1}
                            {order.billing.address.address2
                              ? `, ${order.billing.address.address2}`
                              : ''}
                          </p>
                          <p className="text-muted-foreground">
                            {[
                              order.billing.address.zip,
                              order.billing.address.city,
                              order.billing.address.province,
                            ]
                              .filter(Boolean)
                              .join(', ')}{' '}
                            &middot; {order.billing.address.country}
                          </p>
                        </CardContent>
                      </Card>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {order.invoicePdfUrl && (
                        <Button asChild size="sm" variant="outline">
                          <a
                            href={order.invoicePdfUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <FileText className="mr-1.5 h-3.5 w-3.5" />
                            {t('accountOrders.downloadInvoice', {
                              defaultValue: 'Download invoice',
                            })}
                          </a>
                        </Button>
                      )}
                      {order.tracking?.trackingUrl && (
                        <Button asChild size="sm" variant="outline">
                          <a
                            href={order.tracking.trackingUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <ExternalLink className="mr-1.5 h-3.5 w-3.5" />
                            {t('accountOrders.trackCarrier', {
                              defaultValue: 'Track with carrier',
                            })}
                          </a>
                        </Button>
                      )}
                      <Button asChild size="sm" variant="ghost">
                        <Link
                          href={`/order-tracking?orderNumber=${encodeURIComponent(order.orderNumber)}`}
                        >
                          <PackageSearch className="mr-1.5 h-3.5 w-3.5" />
                          {t('accountOrders.openTrackingPage', {
                            defaultValue: 'Open tracking view',
                          })}
                        </Link>
                      </Button>
                    </div>
                  </CardContent>
                )}
              </Card>
            )
          })}

          {hasMore && (
            <div className="pt-2 text-center">
              <Button
                type="button"
                variant="outline"
                disabled={loadingMore}
                onClick={() => void loadOrders(orders.length, true)}
              >
                {loadingMore ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {t('accountOrders.loadingMore', { defaultValue: 'Loading more...' })}
                  </>
                ) : (
                  t('accountOrders.loadMore', { defaultValue: 'Load more orders' })
                )}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

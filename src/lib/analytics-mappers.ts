export type GAItem = {
  item_id: string
  item_name: string
  item_brand?: string
  item_category?: string
  item_variant?: string
  price?: number
  discount?: number
  quantity?: number
  index?: number
  item_list_id?: string
  item_list_name?: string
  coupon?: string
}

export type MoneyLike = {
  amount: number
  currencyCode?: string | null
} | null

export type ProductLike = {
  id: string
  name: string
  sku?: string | null
  basePrice?: MoneyLike
  compareAtPrice?: MoneyLike
  category?: { name?: string | null } | null
  collections?: Array<{ name?: string | null }> | null
  specifications?: Array<{ key: string; value: string }> | null
}

export type CartItemLike = {
  id?: string
  product: ProductLike
  variant?: { name?: string | null } | null
  quantity: number
  unitPrice?: MoneyLike
  appliedDiscounts?: Array<{ couponCode?: string | null }> | null
}

export type CartLike = {
  id?: string
  items: CartItemLike[]
  totals?: {
    total?: MoneyLike
    subtotal?: MoneyLike
  } | null
  appliedCoupons?: Array<{ couponCode?: string | null }> | null
}

export type OrderItemLike = {
  product: ProductLike
  variant?: { name?: string | null } | null
  quantity: number
  unitPrice?: MoneyLike
  appliedDiscounts?: Array<{ couponCode?: string | null }> | null
  discounts?: Array<{ couponCode?: string | null }> | null
}

export type OrderLike = {
  id: string
  orderNumber: string
  items: OrderItemLike[]
  totals: {
    currency?: string | null
    total: { amount: number; currencyCode?: string | null }
    tax?: { amount: number } | null
    shipping?: { amount: number } | null
  }
  appliedCoupons?: Array<{ couponCode?: string | null }> | null
}

export type GAItemOptions = {
  quantity?: number
  variant?: string
  index?: number
  listId?: string
  listName?: string
  priceOverride?: number
  coupon?: string
}

const BRAND_SPEC_KEYS = new Set(['brand', 'manufacturer', 'gyarto', 'marka'])

function extractBrand(specs?: Array<{ key: string; value: string }> | null): string | undefined {
  if (!specs || specs.length === 0) return undefined
  for (const spec of specs) {
    if (BRAND_SPEC_KEYS.has(spec.key.toLowerCase()) && spec.value?.trim()) {
      return spec.value.trim()
    }
  }
  return undefined
}

function extractCategory(product: ProductLike): string | undefined {
  const categoryName = product.category?.name?.trim()
  if (categoryName) return categoryName
  const firstCollection = product.collections?.[0]?.name?.trim()
  return firstCollection || undefined
}

export function joinCoupons(
  coupons?: Array<{ couponCode?: string | null }> | null,
): string | undefined {
  if (!coupons || coupons.length === 0) return undefined
  const codes = coupons
    .map((c) => c.couponCode?.trim())
    .filter((code): code is string => Boolean(code))
  if (codes.length === 0) return undefined
  return Array.from(new Set(codes)).join(',')
}

export function productToGaItem(product: ProductLike, options: GAItemOptions = {}): GAItem {
  const price = options.priceOverride ?? product.basePrice?.amount
  const compareAt = product.compareAtPrice?.amount
  const discount =
    typeof price === 'number' && typeof compareAt === 'number' && compareAt > price
      ? Number((compareAt - price).toFixed(2))
      : undefined

  const item: GAItem = {
    item_id: product.id,
    item_name: product.name,
  }

  const brand = extractBrand(product.specifications)
  if (brand) item.item_brand = brand

  const category = extractCategory(product)
  if (category) item.item_category = category

  if (options.variant?.trim()) item.item_variant = options.variant.trim()
  if (typeof price === 'number' && Number.isFinite(price)) item.price = price
  if (typeof discount === 'number' && discount > 0) item.discount = discount
  if (typeof options.quantity === 'number' && options.quantity > 0) item.quantity = options.quantity
  if (typeof options.index === 'number' && options.index >= 0) item.index = options.index
  if (options.listId?.trim()) item.item_list_id = options.listId.trim()
  if (options.listName?.trim()) item.item_list_name = options.listName.trim()
  if (options.coupon?.trim()) item.coupon = options.coupon.trim()

  return item
}

export function cartItemToGaItem(
  item: CartItemLike,
  options: Omit<GAItemOptions, 'quantity' | 'variant' | 'priceOverride'> = {},
): GAItem {
  const coupon = options.coupon ?? joinCoupons(item.appliedDiscounts)
  return productToGaItem(item.product, {
    ...options,
    quantity: item.quantity,
    variant: item.variant?.name || undefined,
    priceOverride: item.unitPrice?.amount ?? item.product.basePrice?.amount,
    coupon,
  })
}

export function orderItemToGaItem(
  item: OrderItemLike,
  options: Omit<GAItemOptions, 'quantity' | 'variant' | 'priceOverride'> = {},
): GAItem {
  const coupon = options.coupon ?? joinCoupons(item.appliedDiscounts ?? item.discounts)
  return productToGaItem(item.product, {
    ...options,
    quantity: item.quantity,
    variant: item.variant?.name || undefined,
    priceOverride: item.unitPrice?.amount ?? item.product.basePrice?.amount,
    coupon,
  })
}

export function cartToGaPayload(cart: CartLike): {
  currency: string
  value: number
  coupon?: string
  items: GAItem[]
} {
  const currency = (
    cart.totals?.total?.currencyCode ||
    cart.items[0]?.unitPrice?.currencyCode ||
    cart.items[0]?.product.basePrice?.currencyCode ||
    'HUF'
  ).toUpperCase()
  const items = cart.items.map((item, index) => cartItemToGaItem(item, { index }))
  const computedValue = items.reduce(
    (sum, item) => sum + (item.price ?? 0) * (item.quantity ?? 1),
    0,
  )
  const value =
    typeof cart.totals?.total?.amount === 'number' && Number.isFinite(cart.totals.total.amount)
      ? cart.totals.total.amount
      : computedValue
  const coupon = joinCoupons(cart.appliedCoupons)

  return {
    currency,
    value,
    ...(coupon ? { coupon } : {}),
    items,
  }
}

export function orderToPurchasePayload(order: OrderLike): {
  transaction_id: string
  currency: string
  value: number
  tax?: number
  shipping?: number
  coupon?: string
  items: GAItem[]
} {
  const currency = (
    order.totals.currency ||
    order.totals.total.currencyCode ||
    'HUF'
  ).toUpperCase()
  const coupon = joinCoupons(order.appliedCoupons)
  const items = order.items.map((item, index) => orderItemToGaItem(item, { index }))
  const computedValue = items.reduce(
    (sum, item) => sum + (item.price ?? 0) * (item.quantity ?? 1),
    0,
  )
  const value =
    typeof order.totals.total?.amount === 'number' && Number.isFinite(order.totals.total.amount)
      ? order.totals.total.amount
      : computedValue

  return {
    transaction_id: order.orderNumber?.trim() || order.id,
    currency,
    value,
    ...(typeof order.totals.tax?.amount === 'number' ? { tax: order.totals.tax.amount } : {}),
    ...(typeof order.totals.shipping?.amount === 'number'
      ? { shipping: order.totals.shipping.amount }
      : {}),
    ...(coupon ? { coupon } : {}),
    items,
  }
}

export function isAnalyticsDebugEnabled(
  env: Record<string, string | undefined> = {},
  search = '',
): boolean {
  if (env.NEXT_PUBLIC_GA_DEBUG === 'true') return true
  if (!search) return false
  try {
    const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search)
    return params.get('ga_debug') === '1' || params.get('ga_debug') === 'true'
  } catch {
    return false
  }
}

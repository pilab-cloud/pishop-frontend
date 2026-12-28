import { bcp47Locale, getSiteBaseUrl, storeConfig } from '@/config/store.config'
import { client } from '@/lib/client'
import { GET_COLLECTIONS_QUERY } from '@/lib/client/queries/collection'
import {
  ADD_TO_CART,
  CREATE_CART,
  GET_CART,
  REMOVE_FROM_CART,
  UPDATE_CART_ITEM,
} from '@/lib/client/queries/cart'
import {
  CREATE_CHECKOUT,
  GET_CHECKOUT_SESSION,
  PROCESS_PAYMENT,
  UPDATE_CHECKOUT_CUSTOMER,
  UPDATE_CHECKOUT_SHIPPING,
  VALIDATE_CHECKOUT,
} from '@/lib/client/queries/checkout'
import { CREATE_ORDER } from '@/lib/client/queries/orders'
import type {
  AddToCartResponse,
  Address,
  Cart,
  CheckoutSession,
  CreateCartResponse,
  CreateCheckoutResponse,
  CreateOrderResponse,
  Order,
  ProcessPaymentResponse,
  Product,
  RemoveFromCartResponse,
  UpdateCartItemResponse,
  UpdateCheckoutCustomerResponse,
  UpdateCheckoutShippingResponse,
  ValidateCheckoutResponse,
} from '@/lib/client/types'
import { formatMoney } from '@/lib/money'
import { randomUUID } from 'node:crypto'

export const ACP_PROTOCOL_VERSION = '2026-04-17'
export const UCP_PROTOCOL_VERSION = '2026-08-25'

const PENDING_BUYER_EMAIL = 'pending-buyer@agent.pishop.local'
const PENDING_ADDRESS_LINE = 'Pending Agent Fulfillment Address'

export const AGENT_CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
  'Access-Control-Allow-Headers':
    'Content-Type, Accept, Authorization, Idempotency-Key, API-Version, UCP-Agent, Request-Id, Mcp-Session-Id, MCP-Protocol-Version',
  'API-Version': ACP_PROTOCOL_VERSION,
}

export interface AgentLineItemInput {
  id?: string
  product_id?: string
  productId?: string
  slug?: string
  variant_id?: string
  variantId?: string
  quantity?: number
}

export interface AgentAddressInput {
  name?: string
  first_name?: string
  firstName?: string
  last_name?: string
  lastName?: string
  line_one?: string
  address1?: string
  line_two?: string
  address2?: string
  city?: string
  state?: string
  province?: string
  country?: string
  postal_code?: string
  zip?: string
  phone?: string
  phone_number?: string
}

export interface AgentBuyerInput {
  email?: string
  first_name?: string
  firstName?: string
  last_name?: string
  lastName?: string
  name?: string
  phone?: string
  phone_number?: string
}

export interface AgentCartDto {
  id: string
  currency: string
  item_count: number
  items: Array<{
    id: string
    product_id: string
    variant_id?: string
    slug?: string
    name: string
    quantity: number
    unit_price: { amount: number; currency: string; formatted: string }
    total_price: { amount: number; currency: string; formatted: string }
    url?: string
  }>
  totals: {
    subtotal: number
    tax: number
    shipping: number
    discount: number
    total: number
    currency: string
    formatted_total: string
  }
  links: {
    self: string
    cart_url: string
    checkout_url: string
  }
}

export interface AgentCheckoutSessionDto {
  id: string
  protocol: {
    acp_version: string
    ucp_version: string
  }
  cart_id: string
  status: 'not_ready_for_payment' | 'ready_for_payment' | 'completed' | 'canceled' | 'in_progress'
  currency: string
  line_items: Array<{
    id: string
    item: {
      id: string
      product_id: string
      variant_id?: string
      slug?: string
      name: string
      quantity: number
    }
    base_amount: number
    discount: number
    subtotal: number
    tax: number
    total: number
  }>
  totals: Array<{
    type: 'subtotal' | 'discount' | 'fulfillment' | 'tax' | 'total'
    display_text: string
    amount: number
  }>
  buyer?: {
    email?: string
    first_name?: string
    last_name?: string
    phone_number?: string
  }
  fulfillment_address?: {
    name?: string
    line_one?: string
    line_two?: string
    city?: string
    state?: string
    country?: string
    postal_code?: string
  }
  fulfillment_option_id?: string
  fulfillment_options: Array<{
    type: 'shipping'
    id: string
    title: string
    subtitle?: string
    subtotal: number
    tax: number
    total: number
  }>
  payment_provider: {
    provider: 'stripe'
    supported_payment_methods: string[]
  }
  payment_status?: string
  messages: Array<{
    type: 'info' | 'error'
    code: string
    content: string
    content_type: 'plain'
  }>
  continue_url: string
  links: Array<{
    type: 'terms_of_use' | 'privacy_policy' | 'self' | 'checkout'
    url: string
  }>
  expires_at?: string
}

export function normalizeBuyer(input?: AgentBuyerInput | null): {
  email: string
  firstName?: string
  lastName?: string
  phone?: string
  isGuest: boolean
} | null {
  if (!input || !input.email?.trim()) return null
  const fullName = input.name?.trim() || ''
  const nameParts = fullName ? fullName.split(/\s+/) : []
  const firstName = input.first_name?.trim() || input.firstName?.trim() || nameParts[0] || undefined
  const lastName =
    input.last_name?.trim() ||
    input.lastName?.trim() ||
    (nameParts.length > 1 ? nameParts.slice(1).join(' ') : undefined)
  const phone = input.phone_number?.trim() || input.phone?.trim() || undefined

  return {
    email: input.email.trim(),
    ...(firstName ? { firstName } : {}),
    ...(lastName ? { lastName } : {}),
    ...(phone ? { phone } : {}),
    isGuest: true,
  }
}

export function normalizeAddress(input?: AgentAddressInput | null): Address | null {
  if (!input) return null
  const address1 = input.line_one?.trim() || input.address1?.trim() || ''
  const city = input.city?.trim() || ''
  const country = (input.country?.trim() || storeConfig.merchant.country || 'HU').toUpperCase()
  const zip = input.postal_code?.trim() || input.zip?.trim() || ''
  if (!address1 || !city || !zip) return null

  const fullName = input.name?.trim() || ''
  const nameParts = fullName ? fullName.split(/\s+/) : []
  const firstName = input.first_name?.trim() || input.firstName?.trim() || nameParts[0] || 'Customer'
  const lastName =
    input.last_name?.trim() ||
    input.lastName?.trim() ||
    (nameParts.length > 1 ? nameParts.slice(1).join(' ') : 'Buyer')

  return {
    firstName,
    lastName,
    address1,
    ...(input.line_two?.trim() || input.address2?.trim()
      ? { address2: input.line_two?.trim() || input.address2?.trim() }
      : {}),
    city,
    province: input.state?.trim() || input.province?.trim() || city,
    country,
    zip,
    ...(input.phone_number?.trim() || input.phone?.trim()
      ? { phone: input.phone_number?.trim() || input.phone?.trim() }
      : {}),
  }
}

export function formatAgentCart(cart: Cart, baseUrl = getSiteBaseUrl()): AgentCartDto {
  const currency = (
    cart.totals?.total?.currencyCode ||
    cart.totals?.subtotal?.currencyCode ||
    storeConfig.defaultCurrency
  ).toUpperCase()

  return {
    id: cart.id,
    currency,
    item_count: cart.totals?.itemCount ?? cart.items.reduce((sum, item) => sum + item.quantity, 0),
    items: cart.items.map((item) => {
      const unitCurrency = (item.unitPrice?.currencyCode || currency).toUpperCase()
      const totalCurrency = (item.totalPrice?.currencyCode || currency).toUpperCase()
      return {
        id: item.id,
        product_id: item.productId,
        ...(item.variantId ? { variant_id: item.variantId } : {}),
        ...(item.product?.slug ? { slug: item.product.slug } : {}),
        name: item.product?.name || item.variant?.name || item.productId,
        quantity: item.quantity,
        unit_price: {
          amount: item.unitPrice?.amount ?? 0,
          currency: unitCurrency,
          formatted: formatMoney(item.unitPrice ?? { amount: 0, currencyCode: unitCurrency }),
        },
        total_price: {
          amount: item.totalPrice?.amount ?? 0,
          currency: totalCurrency,
          formatted: formatMoney(item.totalPrice ?? { amount: 0, currencyCode: totalCurrency }),
        },
        ...(item.product?.slug ? { url: `${baseUrl}/product/${item.product.slug}` } : {}),
      }
    }),
    totals: {
      subtotal: cart.totals?.subtotal?.amount ?? 0,
      tax: cart.totals?.tax?.amount ?? 0,
      shipping: cart.totals?.shipping?.amount ?? 0,
      discount: cart.totals?.discount?.amount ?? 0,
      total: cart.totals?.total?.amount ?? 0,
      currency,
      formatted_total: formatMoney(
        cart.totals?.total ?? { amount: 0, currencyCode: currency },
      ),
    },
    links: {
      self: `${baseUrl}/api/acp/carts/${encodeURIComponent(cart.id)}`,
      cart_url: `${baseUrl}/cart?cartId=${encodeURIComponent(cart.id)}`,
      checkout_url: `${baseUrl}/checkout?cartId=${encodeURIComponent(cart.id)}`,
    },
  }
}

export function mapCheckoutStatus(
  session: CheckoutSession,
): AgentCheckoutSessionDto['status'] {
  const raw = String(session.status || '').toUpperCase()
  if (raw === 'COMPLETED' || raw === 'CONFIRMED') return 'completed'
  if (raw === 'CANCELLED' || raw === 'CANCELED' || raw === 'EXPIRED') return 'canceled'
  const hasRealCustomer = Boolean(
    session.customer?.email && session.customer.email !== PENDING_BUYER_EMAIL,
  )
  const addr = session.shipping?.address || session.customer?.shippingAddress
  const hasRealAddress = Boolean(addr?.address1 && addr.address1 !== PENDING_ADDRESS_LINE)
  const hasItems = (session.cart?.items?.length ?? 0) > 0
  if (hasRealCustomer && hasRealAddress && hasItems) {
    return 'ready_for_payment'
  }
  return 'not_ready_for_payment'
}

export async function fetchAvailableFulfillmentOptions(): Promise<
  AgentCheckoutSessionDto['fulfillment_options']
> {
  try {
    const providers = await client.getShippingProviders()
    const activeProviders = providers.filter((p) => p.isActive !== false)
    const methodLists = await Promise.all(
      activeProviders.map((p) => client.getShippingMethods(p.id).catch(() => [])),
    )
    const options: AgentCheckoutSessionDto['fulfillment_options'] = []
    const seen = new Set<string>()
    for (const methods of methodLists) {
      for (const m of methods) {
        if (m.isActive === false || seen.has(m.id)) continue
        seen.add(m.id)
        const cost = m.cost?.amount ?? 0
        options.push({
          type: 'shipping',
          id: m.id,
          title: m.name,
          ...(m.description ? { subtitle: m.description } : {}),
          subtotal: cost,
          tax: 0,
          total: cost,
        })
      }
    }
    if (options.length > 0) return options
  } catch {
    // Fallback below
  }

  const fallbackCost = storeConfig.merchant.shippingRateAmount
  return [
    {
      type: 'shipping',
      id: 'dpd',
      title: 'Standard Shipping',
      subtitle: `${storeConfig.merchant.transitDaysMin}-${storeConfig.merchant.transitDaysMax} business days (${storeConfig.merchant.shippingCountries.join(', ')})`,
      subtotal: fallbackCost,
      tax: 0,
      total: fallbackCost,
    },
  ]
}

export async function listAgentCollections(limit = 25): Promise<
  Array<{ id: string; name: string; slug: string; description?: string }>
> {
  const apollo = client.getApolloClient()
  const { data } = await apollo.query<{
    collections?: Array<{ id: string; name: string; slug: string; description?: string }>
  }>({
    query: GET_COLLECTIONS_QUERY,
    variables: { pagination: { page: 1, limit } },
    fetchPolicy: 'no-cache',
  })
  return data?.collections ?? []
}

export function formatAgentCheckoutSession(
  session: CheckoutSession,
  baseUrl = getSiteBaseUrl(),
  overrideStatus?: AgentCheckoutSessionDto['status'],
  availableFulfillmentOptions?: AgentCheckoutSessionDto['fulfillment_options'],
): AgentCheckoutSessionDto {
  const currency = (
    session.totals?.currency ||
    session.totals?.total?.currencyCode ||
    session.cart?.totals?.total?.currencyCode ||
    storeConfig.defaultCurrency
  ).toLowerCase()

  const subtotal = session.totals?.subtotal?.amount ?? session.cart?.totals?.subtotal?.amount ?? 0
  const discount = session.totals?.discount?.amount ?? session.cart?.totals?.discount?.amount ?? 0
  const shipping = session.totals?.shipping?.amount ?? session.cart?.totals?.shipping?.amount ?? 0
  const tax = session.totals?.tax?.amount ?? session.cart?.totals?.tax?.amount ?? 0
  const total = session.totals?.total?.amount ?? session.cart?.totals?.total?.amount ?? subtotal

  const status = overrideStatus ?? mapCheckoutStatus(session)
  const continueUrl = `${baseUrl}/checkout?sessionId=${encodeURIComponent(session.id)}&cartId=${encodeURIComponent(session.cartId)}`

  const hasRealBuyer = Boolean(
    session.customer?.email && session.customer.email !== PENDING_BUYER_EMAIL,
  )
  const rawAddr = session.shipping?.address || session.customer?.shippingAddress
  const hasRealAddress = Boolean(rawAddr?.address1 && rawAddr.address1 !== PENDING_ADDRESS_LINE)

  const messages: AgentCheckoutSessionDto['messages'] = []
  if (!hasRealBuyer) {
    messages.push({
      type: 'info',
      code: 'missing_buyer_email',
      content: 'Provide buyer.email (or complete checkout in the browser via continue_url) before payment.',
      content_type: 'plain',
    })
  }
  if (!hasRealAddress) {
    messages.push({
      type: 'info',
      code: 'missing_fulfillment_address',
      content: 'Provide fulfillment_address (line_one, city, postal_code, country) to lock shipping.',
      content_type: 'plain',
    })
  }

  const shippingMethod = session.shipping?.method
  const fulfillmentOptions: AgentCheckoutSessionDto['fulfillment_options'] =
    availableFulfillmentOptions && availableFulfillmentOptions.length > 0
      ? availableFulfillmentOptions
      : shippingMethod
        ? [
            {
              type: 'shipping',
              id: shippingMethod.id,
              title: shippingMethod.name,
              ...(shippingMethod.description ? { subtitle: shippingMethod.description } : {}),
              subtotal: shippingMethod.cost?.amount ?? shipping,
              tax: 0,
              total: shippingMethod.cost?.amount ?? shipping,
            },
          ]
        : [
            {
              type: 'shipping',
              id: 'dpd',
              title: 'Standard Shipping',
              subtitle: `${storeConfig.merchant.transitDaysMin}-${storeConfig.merchant.transitDaysMax} business days (${storeConfig.merchant.shippingCountries.join(', ')})`,
              subtotal: shipping,
              tax: 0,
              total: shipping,
            },
          ]

  return {
    id: session.id,
    protocol: {
      acp_version: ACP_PROTOCOL_VERSION,
      ucp_version: UCP_PROTOCOL_VERSION,
    },
    cart_id: session.cartId,
    status,
    currency,
    line_items: (session.cart?.items ?? []).map((item) => {
      const itemDiscount = (item.appliedDiscounts ?? []).reduce(
        (sum, d) => sum + (d.amount?.amount ?? 0),
        0,
      )
      const baseAmount = (item.unitPrice?.amount ?? 0) * item.quantity
      const lineTotal = item.totalPrice?.amount ?? Math.max(0, baseAmount - itemDiscount)
      return {
        id: item.id,
        item: {
          id: item.product?.slug || item.productId,
          product_id: item.productId,
          ...(item.variantId ? { variant_id: item.variantId } : {}),
          ...(item.product?.slug ? { slug: item.product.slug } : {}),
          name: item.product?.name || item.variant?.name || item.productId,
          quantity: item.quantity,
        },
        base_amount: baseAmount,
        discount: itemDiscount,
        subtotal: Math.max(0, baseAmount - itemDiscount),
        tax: 0,
        total: lineTotal,
      }
    }),
    totals: [
      { type: 'subtotal', display_text: 'Subtotal', amount: subtotal },
      ...(discount > 0
        ? [{ type: 'discount' as const, display_text: 'Discount', amount: discount }]
        : []),
      { type: 'fulfillment', display_text: 'Shipping', amount: shipping },
      { type: 'tax', display_text: 'Tax', amount: tax },
      { type: 'total', display_text: 'Total', amount: total },
    ],
    ...(hasRealBuyer && session.customer
      ? {
          buyer: {
            ...(session.customer.email ? { email: session.customer.email } : {}),
            ...(session.customer.firstName ? { first_name: session.customer.firstName } : {}),
            ...(session.customer.lastName ? { last_name: session.customer.lastName } : {}),
            ...(session.customer.phone ? { phone_number: session.customer.phone } : {}),
          },
        }
      : {}),
    ...(hasRealAddress && rawAddr
      ? {
          fulfillment_address: {
            name: [rawAddr.firstName, rawAddr.lastName].filter(Boolean).join(' ') || undefined,
            line_one: rawAddr.address1,
            ...(rawAddr.address2 ? { line_two: rawAddr.address2 } : {}),
            city: rawAddr.city,
            state: rawAddr.province,
            country: rawAddr.country,
            postal_code: rawAddr.zip,
          },
        }
      : {}),
    ...(shippingMethod?.id ? { fulfillment_option_id: shippingMethod.id } : {}),
    fulfillment_options: fulfillmentOptions,
    payment_provider: {
      provider: 'stripe',
      supported_payment_methods: ['card', 'revolut_pay'],
    },
    ...(session.payment?.status ? { payment_status: session.payment.status } : {}),
    messages,
    continue_url: continueUrl,
    links: [
      { type: 'self', url: `${baseUrl}/api/acp/checkout_sessions/${encodeURIComponent(session.id)}` },
      { type: 'checkout', url: continueUrl },
      { type: 'terms_of_use', url: `${baseUrl}/terms` },
      { type: 'privacy_policy', url: `${baseUrl}/privacy` },
    ],
    ...(session.expiresAt ? { expires_at: session.expiresAt } : {}),
  }
}

/**
 * Full-text catalog search using `client.searchProducts` (Meilisearch) with
 * graceful fallback to `client.getProducts` if search-service returns empty on browse queries.
 */
export async function searchCatalogProducts(options: {
  query?: string
  category?: string
  collection?: string
  minPrice?: number
  maxPrice?: number
  limit?: number
  page?: number
}): Promise<{ products: Product[]; total: number }> {
  const query = options.query?.trim() || ''
  const limit = Math.min(Math.max(Number(options.limit) || 12, 1), 50)
  const page = Math.max(Number(options.page) || 1, 1)

  const searchResult = await client.searchProducts({
    ...(query ? { query } : {}),
    ...(options.category ? { categorySlug: options.category } : {}),
    ...(options.collection ? { collectionSlug: options.collection } : {}),
    ...(typeof options.minPrice === 'number' && Number.isFinite(options.minPrice)
      ? { minPrice: options.minPrice }
      : {}),
    ...(typeof options.maxPrice === 'number' && Number.isFinite(options.maxPrice)
      ? { maxPrice: options.maxPrice }
      : {}),
    pagination: { page, limit },
  })

  if (searchResult.products.length > 0 || query) {
    return {
      products: searchResult.products,
      total: searchResult.total || searchResult.products.length,
    }
  }

  // Fallback when browsing without a query and search index returns empty
  const fallback = await client.getProducts(
    { page, limit },
    {
      ...(options.category ? { category: options.category } : {}),
      ...(options.collection ? { collection: options.collection } : {}),
      isActive: true,
    },
  )
  return { products: fallback, total: fallback.length }
}

/**
 * Resolves a product reference (Mongo/UUID product ID, URL slug, or SKU) to a product ID.
 */
export async function resolveProductId(item: AgentLineItemInput): Promise<{
  productId: string
  variantId?: string
}> {
  const variantId = item.variant_id?.trim() || item.variantId?.trim() || undefined
  const directProductId = item.product_id?.trim() || item.productId?.trim()
  const slugOrId = item.slug?.trim() || item.id?.trim()

  // If an explicit product_id looks like a real ID (hex/UUID) and no slug lookup needed, verify via getProduct if ambiguous
  if (directProductId) {
    const product = await client.getProduct(directProductId)
    if (product?.id) {
      return { productId: product.id, variantId }
    }
    return { productId: directProductId, variantId }
  }

  if (!slugOrId) {
    throw new Error('Each item must provide "product_id", "slug", or "id"')
  }

  const product = await client.getProduct(slugOrId)
  if (!product?.id) {
    throw new Error(`Product not found: "${slugOrId}"`)
  }
  return { productId: product.id, variantId }
}

/**
 * Stateless server-side cart creation using Apollo directly (never mutates singleton `_cartId`).
 */
export async function createAgentCart(
  initialItems?: AgentLineItemInput[],
): Promise<Cart> {
  const apollo = client.getApolloClient()
  const sessionId = `agent_${randomUUID()}`

  const { data } = await apollo.mutate<CreateCartResponse>({
    mutation: CREATE_CART,
    variables: {
      input: { sessionId },
    },
  })

  if (!data?.createCart?.success || !data.createCart.cart) {
    const msg = data?.createCart?.errors?.[0]?.message || 'Failed to create cart'
    throw new Error(msg)
  }

  let cart = data.createCart.cart as Cart

  if (initialItems && initialItems.length > 0) {
    for (const item of initialItems) {
      const qty = Math.max(1, Math.min(99, Math.floor(Number(item.quantity) || 1)))
      const { productId, variantId } = await resolveProductId(item)
      cart = await addAgentCartItemRaw(cart.id, productId, qty, variantId)
    }
  }

  return cart
}

export async function getAgentCart(cartId: string): Promise<Cart | null> {
  const id = cartId.trim()
  if (!id) return null
  const apollo = client.getApolloClient()
  const { data } = await apollo.query<{ cart: Cart | null }>({
    query: GET_CART,
    variables: { id },
    fetchPolicy: 'no-cache',
  })
  return data?.cart ?? null
}

async function addAgentCartItemRaw(
  cartId: string,
  productId: string,
  quantity: number,
  variantId?: string,
): Promise<Cart> {
  const apollo = client.getApolloClient()
  const { data } = await apollo.mutate<AddToCartResponse>({
    mutation: ADD_TO_CART,
    variables: {
      input: {
        cartId,
        productId,
        quantity,
        ...(variantId ? { variantId } : {}),
      },
    },
  })

  if (!data?.addToCart?.success || !data.addToCart.cart) {
    const msg = data?.addToCart?.errors?.[0]?.message || 'Failed to add item to cart'
    throw new Error(msg)
  }
  return data.addToCart.cart as Cart
}

export async function addAgentCartItem(
  cartId: string | undefined,
  item: AgentLineItemInput,
): Promise<Cart> {
  const qty = Math.max(1, Math.min(99, Math.floor(Number(item.quantity) || 1)))
  const { productId, variantId } = await resolveProductId(item)
  const targetCartId = cartId?.trim() || (await createAgentCart()).id
  return addAgentCartItemRaw(targetCartId, productId, qty, variantId)
}

export async function updateAgentCartItem(
  cartId: string,
  itemId: string,
  quantity: number,
): Promise<Cart> {
  const qty = Math.floor(Number(quantity))
  if (!Number.isFinite(qty) || qty <= 0) {
    return removeAgentCartItem(cartId, itemId)
  }

  const apollo = client.getApolloClient()
  const { data } = await apollo.mutate<UpdateCartItemResponse>({
    mutation: UPDATE_CART_ITEM,
    variables: {
      input: {
        cartId: cartId.trim(),
        itemId: itemId.trim(),
        quantity: Math.min(99, qty),
      },
    },
  })

  if (!data?.updateCartItem?.success || !data.updateCartItem.cart) {
    const msg = data?.updateCartItem?.errors?.[0]?.message || 'Failed to update cart item'
    throw new Error(msg)
  }
  return data.updateCartItem.cart as Cart
}

export async function removeAgentCartItem(cartId: string, itemId: string): Promise<Cart> {
  const apollo = client.getApolloClient()
  const { data } = await apollo.mutate<RemoveFromCartResponse>({
    mutation: REMOVE_FROM_CART,
    variables: {
      input: {
        cartId: cartId.trim(),
        itemId: itemId.trim(),
      },
    },
  })

  if (!data?.removeFromCart?.success || !data.removeFromCart.cart) {
    const msg = data?.removeFromCart?.errors?.[0]?.message || 'Failed to remove cart item'
    throw new Error(msg)
  }
  return data.removeFromCart.cart as Cart
}

export interface CreateAgentCheckoutInput {
  cart_id?: string
  cartId?: string
  items?: AgentLineItemInput[]
  buyer?: AgentBuyerInput
  customer?: AgentBuyerInput
  fulfillment_address?: AgentAddressInput
  shipping_address?: AgentAddressInput
  shipping_method_id?: string
  fulfillment_option_id?: string
  payment_method?: 'CREDIT_CARD' | 'REVOLUT_PAY' | 'BANK_TRANSFER' | 'CASH_ON_DELIVERY'
  metadata?: Record<string, unknown>
}

export async function createAgentCheckoutSession(
  input: CreateAgentCheckoutInput,
): Promise<CheckoutSession> {
  let cartId = input.cart_id?.trim() || input.cartId?.trim() || ''

  if (!cartId) {
    if (!input.items || input.items.length === 0) {
      throw new Error('Provide either "cart_id" or a non-empty "items" array')
    }
    const cart = await createAgentCart(input.items)
    cartId = cart.id
  } else if (input.items && input.items.length > 0) {
    for (const item of input.items) {
      await addAgentCartItem(cartId, item)
    }
  }

  const buyer = normalizeBuyer(input.buyer ?? input.customer)
  const address = normalizeAddress(input.fulfillment_address ?? input.shipping_address)
  const availableOptions = await fetchAvailableFulfillmentOptions()
  const shippingMethodId =
    input.fulfillment_option_id?.trim() ||
    input.shipping_method_id?.trim() ||
    availableOptions[0]?.id ||
    'dpd'

  const effectiveAddress: Address = address ?? {
    firstName: buyer?.firstName || 'Guest',
    lastName: buyer?.lastName || 'Customer',
    address1: PENDING_ADDRESS_LINE,
    city: 'Budapest',
    province: 'Budapest',
    country: storeConfig.merchant.country || 'HU',
    zip: '1011',
  }

  const customerInput = {
    email: buyer?.email || PENDING_BUYER_EMAIL,
    ...(buyer?.firstName ? { firstName: buyer.firstName } : { firstName: 'Guest' }),
    ...(buyer?.lastName ? { lastName: buyer.lastName } : { lastName: 'Customer' }),
    ...(buyer?.phone ? { phone: buyer.phone } : {}),
    isGuest: true,
    shippingAddress: effectiveAddress,
    billingAddress: effectiveAddress,
  }

  const shippingInput = {
    methodId: shippingMethodId,
    address: effectiveAddress,
  }

  const apollo = client.getApolloClient()
  // Default to deferred checkout creation (BANK_TRANSFER) so agent quote/handoff
  // sessions persist cleanly without locking 1-of-1 refurbished stock or creating
  // premature Stripe PaymentIntents before buyer confirmation at `continue_url`.
  const effectivePaymentMethod = input.payment_method || 'BANK_TRANSFER'

  const { data } = await apollo.mutate<CreateCheckoutResponse>({
    mutation: CREATE_CHECKOUT,
    variables: {
      input: {
        cartId,
        customer: customerInput,
        shipping: shippingInput,
        paymentMethod: effectivePaymentMethod,
        metadata: {
          source: 'agent_protocol',
          buyer_provided: Boolean(buyer),
          address_provided: Boolean(address),
          ...(input.metadata || {}),
        },
      },
    },
  })

  if (!data?.createCheckout?.success || !data.createCheckout.session) {
    const msg = data?.createCheckout?.errors?.[0]?.message || 'Failed to create checkout session'
    throw new Error(msg)
  }

  return data.createCheckout.session as CheckoutSession
}

export async function getAgentCheckoutSession(sessionId: string): Promise<CheckoutSession | null> {
  const id = sessionId.trim()
  if (!id) return null
  const apollo = client.getApolloClient()
  try {
    const { data } = await apollo.query<{ checkoutSession: CheckoutSession | null }>({
      query: GET_CHECKOUT_SESSION,
      variables: { id },
      fetchPolicy: 'no-cache',
    })
    return data?.checkoutSession ?? null
  } catch {
    return null
  }
}

export async function updateAgentCheckoutSession(
  sessionId: string,
  patch: Partial<CreateAgentCheckoutInput>,
): Promise<CheckoutSession> {
  const existing = await getAgentCheckoutSession(sessionId)
  if (!existing) {
    throw new Error(`Checkout session not found: "${sessionId}"`)
  }

  const apollo = client.getApolloClient()
  const buyer = normalizeBuyer(patch.buyer ?? patch.customer)
  const address = normalizeAddress(patch.fulfillment_address ?? patch.shipping_address)

  if (buyer) {
    const { data } = await apollo.mutate<UpdateCheckoutCustomerResponse>({
      mutation: UPDATE_CHECKOUT_CUSTOMER,
      variables: {
        input: {
          sessionId,
          customer: {
            ...buyer,
            ...(address ? { shippingAddress: address, billingAddress: address } : {}),
          },
        },
      },
    })
    if (!data?.updateCheckoutCustomer?.success) {
      throw new Error(
        data?.updateCheckoutCustomer?.errors?.[0]?.message || 'Failed to update buyer information',
      )
    }
  }

  const shippingMethodId =
    patch.fulfillment_option_id?.trim() || patch.shipping_method_id?.trim() || undefined
  if (shippingMethodId && address) {
    const { data } = await apollo.mutate<UpdateCheckoutShippingResponse>({
      mutation: UPDATE_CHECKOUT_SHIPPING,
      variables: {
        input: {
          sessionId,
          shipping: {
            methodId: shippingMethodId,
            address,
          },
        },
      },
    })
    if (!data?.updateCheckoutShipping?.success) {
      throw new Error(
        data?.updateCheckoutShipping?.errors?.[0]?.message || 'Failed to update shipping details',
      )
    }
  }

  const refreshed = await getAgentCheckoutSession(sessionId)
  if (!refreshed) {
    throw new Error(`Checkout session not found after update: "${sessionId}"`)
  }
  return refreshed
}

export async function completeAgentCheckoutSession(
  sessionId: string,
  baseUrl = getSiteBaseUrl(),
): Promise<{
  session: AgentCheckoutSessionDto
  order?: { id: string; order_number: string; permalink_url: string }
  requires_escalation: boolean
}> {
  const existing = await getAgentCheckoutSession(sessionId)
  if (!existing) {
    throw new Error(`Checkout session not found: "${sessionId}"`)
  }

  const apollo = client.getApolloClient()

  // Validate readiness first
  const { data: validationData } = await apollo.mutate<ValidateCheckoutResponse>({
    mutation: VALIDATE_CHECKOUT,
    variables: { input: { sessionId } },
  })

  const paymentStatus = String(existing.payment?.status || '').toUpperCase()
  const paymentSettled =
    paymentStatus === 'CAPTURED' || paymentStatus === 'SUCCEEDED' || paymentStatus === 'PAID'

  if (!validationData?.validateCheckout?.isValid || !paymentSettled) {
    const dto = formatAgentCheckoutSession(existing, baseUrl)
    dto.messages.push({
      type: 'info',
      code: 'payment_handoff_required',
      content:
        'Payment authorization must be completed interactively by the buyer at continue_url (Stripe / Revolut Pay with 3DS).',
      content_type: 'plain',
    })
    return {
      session: dto,
      requires_escalation: true,
    }
  }

  await apollo.mutate<ProcessPaymentResponse>({
    mutation: PROCESS_PAYMENT,
    variables: { input: { sessionId } },
  })

  const { data: orderData } = await apollo.mutate<CreateOrderResponse>({
    mutation: CREATE_ORDER,
    variables: { input: { sessionId } },
  })

  if (!orderData?.createOrder?.success || !orderData.createOrder.order) {
    throw new Error(orderData?.createOrder?.errors?.[0]?.message || 'Failed to finalize order')
  }

  const order = orderData.createOrder.order as Order
  const refreshed = (await getAgentCheckoutSession(sessionId)) ?? existing
  const dto = formatAgentCheckoutSession(refreshed, baseUrl, 'completed')

  return {
    session: dto,
    order: {
      id: order.id,
      order_number: order.orderNumber,
      permalink_url: `${baseUrl}/order-confirmation?orderId=${encodeURIComponent(order.id)}`,
    },
    requires_escalation: false,
  }
}

export function buildUcpProfileDocument(baseUrl = getSiteBaseUrl()) {
  const apiBase = `${baseUrl}/api/acp`
  return {
    ucp: {
      version: UCP_PROTOCOL_VERSION,
      services: {
        'dev.ucp.shopping': [
          {
            version: UCP_PROTOCOL_VERSION,
            spec: `https://ucp.dev/${UCP_PROTOCOL_VERSION}/specification/overview/`,
            transport: 'rest',
            schema: `${baseUrl}/openapi.json`,
            endpoint: apiBase,
          },
          {
            version: UCP_PROTOCOL_VERSION,
            spec: `https://ucp.dev/${UCP_PROTOCOL_VERSION}/specification/overview/`,
            transport: 'mcp',
            schema: `${baseUrl}/mcp/server-card`,
            endpoint: `${baseUrl}/mcp`,
          },
        ],
      },
      capabilities: {
        'dev.ucp.shopping.catalog': [
          {
            version: UCP_PROTOCOL_VERSION,
            spec: `https://ucp.dev/${UCP_PROTOCOL_VERSION}/specification/shopping/catalog/`,
          },
        ],
        'dev.ucp.shopping.cart': [
          {
            version: UCP_PROTOCOL_VERSION,
            spec: `https://ucp.dev/${UCP_PROTOCOL_VERSION}/specification/shopping/cart/`,
          },
        ],
        'dev.ucp.shopping.checkout': [
          {
            version: UCP_PROTOCOL_VERSION,
            spec: `https://ucp.dev/${UCP_PROTOCOL_VERSION}/specification/shopping/checkout/`,
            schema: `https://ucp.dev/${UCP_PROTOCOL_VERSION}/schemas/shopping/checkout.json`,
          },
        ],
      },
      payment_handlers: {
        'com.stripe.payments': [
          {
            id: 'stripe',
            version: '2026-01-01',
            spec: 'https://stripe.com/docs/payments',
            config: {
              supported_currencies: storeConfig.supportedCurrencies,
              handoff_mode: 'browser_continue_url',
            },
          },
        ],
        'com.revolut.pay': [
          {
            id: 'revolut_pay',
            version: '2026-01-01',
            spec: 'https://developer.revolut.com/docs/merchant/revolut-pay',
            config: {
              supported_currencies: storeConfig.supportedCurrencies,
              handoff_mode: 'browser_continue_url',
            },
          },
        ],
      },
    },
  }
}

export function buildAcpDiscoveryDocument(baseUrl = getSiteBaseUrl()) {
  const apiBase = `${baseUrl}/api/acp`
  return {
    protocol: {
      name: 'acp',
      version: ACP_PROTOCOL_VERSION,
      supported_versions: [ACP_PROTOCOL_VERSION, '2026-01-30'],
      documentation_url: `${baseUrl}/docs`,
      openapi_url: `${baseUrl}/openapi.json`,
    },
    merchant: {
      name: storeConfig.name,
      legal_name: storeConfig.companyName,
      url: baseUrl,
      country: storeConfig.merchant.country,
    },
    api_base_url: apiBase,
    transports: ['rest', 'mcp'],
    authentication: {
      type: 'none',
      guest_checkout: true,
    },
    endpoints: {
      health: `${baseUrl}/api/health`,
      search: `${baseUrl}/.well-known/search?q={query}`,
      carts: `${apiBase}/carts`,
      cart_items: `${apiBase}/carts/{cart_id}/items`,
      checkout_sessions: `${apiBase}/checkout_sessions`,
      ucp_checkout_sessions: `${apiBase}/checkout-sessions`,
      orders: `${apiBase}/orders/{order_id}`,
      mcp: `${baseUrl}/mcp`,
    },
    capabilities: {
      services: ['catalog', 'carts', 'checkout', 'orders'],
      supported_currencies: storeConfig.supportedCurrencies,
      supported_locales: storeConfig.supportedLocales.map((l) => bcp47Locale(l)),
      supported_payment_methods: ['stripe_card', 'revolut_pay'],
      checkout_handoff: true,
    },
  }
}

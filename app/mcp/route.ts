import { getSiteBaseUrl, storeConfig } from '@/config/store.config'
import {
  addAgentCartItem,
  AGENT_CORS_HEADERS,
  completeAgentCheckoutSession,
  createAgentCart,
  createAgentCheckoutSession,
  fetchAvailableFulfillmentOptions,
  formatAgentCart,
  formatAgentCheckoutSession,
  getAgentCart,
  getAgentCheckoutSession,
  listAgentCollections,
  removeAgentCartItem,
  searchCatalogProducts,
  updateAgentCartItem,
  updateAgentCheckoutSession,
  type AgentAddressInput,
  type AgentBuyerInput,
  type AgentLineItemInput,
} from '@/lib/agent-readiness/commerce'
import { client } from '@/lib/client'
import { formatMoney } from '@/lib/money'

export const dynamic = 'force-dynamic'

const SUPPORTED_MCP_VERSIONS = ['2025-06-18', '2025-03-26', '2024-11-05'] as const

const MCP_TOOLS = [
  {
    name: 'search_products',
    description: `Full-text search products in the ${storeConfig.name} catalog by keyword, category, collection, or price range.`,
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Search keyword, brand, spec (e.g. "32GB ThinkPad"), or product name' },
        category: { type: 'string', description: 'Optional category slug filter' },
        collection: { type: 'string', description: 'Optional collection slug filter' },
        min_price: { type: 'number', description: 'Optional minimum price in store currency major units' },
        max_price: { type: 'number', description: 'Optional maximum price in store currency major units' },
        limit: { type: 'integer', minimum: 1, maximum: 50, default: 10 },
        currency: { type: 'string', description: 'Display currency code (e.g. HUF, EUR, USD)' },
      },
    },
  },
  {
    name: 'get_product',
    description: 'Get details, price, stock availability, and URL for a product by slug or ID.',
    inputSchema: {
      type: 'object',
      properties: {
        slug: { type: 'string', description: 'Product URL slug or ID' },
        currency: { type: 'string', description: 'Display currency code (e.g. HUF, EUR, USD)' },
      },
      required: ['slug'],
    },
  },
  {
    name: 'list_collections',
    description: 'List active product collections available in the storefront.',
    inputSchema: {
      type: 'object',
      properties: {
        limit: { type: 'integer', minimum: 1, maximum: 100, default: 25 },
      },
    },
  },
  {
    name: 'get_store_info',
    description: 'Get store metadata, supported locales, currencies, and discovery endpoints (ACP, UCP, OpenAPI, MCP).',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'create_cart',
    description: 'Create a new shopping cart, optionally pre-populated with items.',
    inputSchema: {
      type: 'object',
      properties: {
        items: {
          type: 'array',
          description: 'Optional initial items to add to the cart',
          items: {
            type: 'object',
            properties: {
              product_id: { type: 'string', description: 'Product ID' },
              slug: { type: 'string', description: 'Product URL slug (alternative to product_id)' },
              variant_id: { type: 'string', description: 'Optional variant ID' },
              quantity: { type: 'integer', minimum: 1, maximum: 99, default: 1 },
            },
          },
        },
      },
    },
  },
  {
    name: 'get_cart',
    description: 'Retrieve an existing shopping cart and its calculated totals by cart_id.',
    inputSchema: {
      type: 'object',
      properties: {
        cart_id: { type: 'string', description: 'Cart ID returned by create_cart or add_to_cart' },
      },
      required: ['cart_id'],
    },
  },
  {
    name: 'add_to_cart',
    description: 'Add a product (by slug or product_id) to an existing cart or automatically create a new cart.',
    inputSchema: {
      type: 'object',
      properties: {
        cart_id: { type: 'string', description: 'Optional existing cart ID; creates a new cart if omitted' },
        product_id: { type: 'string', description: 'Product ID' },
        slug: { type: 'string', description: 'Product URL slug (alternative to product_id)' },
        variant_id: { type: 'string', description: 'Optional variant ID' },
        quantity: { type: 'integer', minimum: 1, maximum: 99, default: 1 },
      },
    },
  },
  {
    name: 'update_cart_item',
    description: 'Update the quantity of a line item in a cart (quantity 0 removes the item).',
    inputSchema: {
      type: 'object',
      properties: {
        cart_id: { type: 'string', description: 'Cart ID' },
        item_id: { type: 'string', description: 'Cart line item ID' },
        quantity: { type: 'integer', minimum: 0, maximum: 99 },
      },
      required: ['cart_id', 'item_id', 'quantity'],
    },
  },
  {
    name: 'remove_from_cart',
    description: 'Remove a line item from a shopping cart.',
    inputSchema: {
      type: 'object',
      properties: {
        cart_id: { type: 'string', description: 'Cart ID' },
        item_id: { type: 'string', description: 'Cart line item ID' },
      },
      required: ['cart_id', 'item_id'],
    },
  },
  {
    name: 'create_checkout_session',
    description: 'Create an ACP/UCP checkout session from a cart_id or items array, returning totals and a continue_url for payment handoff.',
    inputSchema: {
      type: 'object',
      properties: {
        cart_id: { type: 'string', description: 'Existing cart ID' },
        items: {
          type: 'array',
          description: 'Items to check out if cart_id is not provided',
          items: {
            type: 'object',
            properties: {
              product_id: { type: 'string' },
              slug: { type: 'string' },
              variant_id: { type: 'string' },
              quantity: { type: 'integer', minimum: 1, maximum: 99, default: 1 },
            },
          },
        },
        buyer: {
          type: 'object',
          properties: {
            email: { type: 'string' },
            first_name: { type: 'string' },
            last_name: { type: 'string' },
            phone_number: { type: 'string' },
          },
        },
        fulfillment_address: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            line_one: { type: 'string' },
            line_two: { type: 'string' },
            city: { type: 'string' },
            state: { type: 'string' },
            country: { type: 'string' },
            postal_code: { type: 'string' },
          },
        },
      },
    },
  },
  {
    name: 'get_checkout_session',
    description: 'Get the current state, totals, payment status, and continue_url of a checkout session.',
    inputSchema: {
      type: 'object',
      properties: {
        session_id: { type: 'string', description: 'Checkout session ID' },
      },
      required: ['session_id'],
    },
  },
  {
    name: 'update_checkout_session',
    description: 'Update buyer or shipping address information on an active checkout session.',
    inputSchema: {
      type: 'object',
      properties: {
        session_id: { type: 'string', description: 'Checkout session ID' },
        buyer: { type: 'object' },
        fulfillment_address: { type: 'object' },
        shipping_method_id: { type: 'string' },
      },
      required: ['session_id'],
    },
  },
  {
    name: 'complete_checkout_session',
    description: 'Validate and finalize a checkout session, or return continue_url when interactive payment (3DS/Stripe/Revolut) is required.',
    inputSchema: {
      type: 'object',
      properties: {
        session_id: { type: 'string', description: 'Checkout session ID' },
      },
      required: ['session_id'],
    },
  },
]

function negotiateProtocolVersion(requested: unknown): string {
  if (typeof requested === 'string' && SUPPORTED_MCP_VERSIONS.includes(requested as (typeof SUPPORTED_MCP_VERSIONS)[number])) {
    return requested
  }
  return SUPPORTED_MCP_VERSIONS[0]
}

function jsonRpcResult(id: unknown, result: unknown) {
  return Response.json(
    { jsonrpc: '2.0', id: id ?? null, result },
    { status: 200, headers: AGENT_CORS_HEADERS },
  )
}

function jsonRpcError(id: unknown, code: number, message: string, status = 200) {
  return Response.json(
    { jsonrpc: '2.0', id: id ?? null, error: { code, message } },
    { status, headers: AGENT_CORS_HEADERS },
  )
}

function toolJson(id: unknown, payload: unknown, isError = false) {
  return jsonRpcResult(id, {
    content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }],
    ...(isError ? { isError: true } : {}),
  })
}

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: AGENT_CORS_HEADERS })
}

export async function DELETE() {
  return new Response(null, { status: 204, headers: AGENT_CORS_HEADERS })
}

export async function GET(request: Request) {
  const accept = request.headers.get('accept') || ''
  // MCP Streamable HTTP spec: stateless servers without SSE streaming MUST return 405
  // when a client explicitly requests an SSE stream via GET.
  if (accept.includes('text/event-stream') && !accept.includes('application/json')) {
    return new Response('SSE streaming is not enabled on this stateless MCP endpoint; use POST.', {
      status: 405,
      headers: {
        ...AGENT_CORS_HEADERS,
        Allow: 'POST, OPTIONS, DELETE',
        'Content-Type': 'text/plain; charset=utf-8',
      },
    })
  }

  const baseUrl = getSiteBaseUrl()
  return Response.json(
    {
      name: `${storeConfig.name} Storefront MCP`,
      transport: 'streamable-http',
      endpoint: `${baseUrl}/mcp`,
      serverCard: `${baseUrl}/mcp/server-card`,
      protocolVersion: SUPPORTED_MCP_VERSIONS[0],
      supportedProtocolVersions: SUPPORTED_MCP_VERSIONS,
      tools: MCP_TOOLS.map((t) => t.name),
    },
    { status: 200, headers: AGENT_CORS_HEADERS },
  )
}

export async function POST(request: Request) {
  let body: { jsonrpc?: string; id?: unknown; method?: string; params?: Record<string, unknown> }
  try {
    body = await request.json()
  } catch {
    return jsonRpcError(null, -32700, 'Parse error', 400)
  }

  const { id, method, params } = body
  const baseUrl = getSiteBaseUrl()

  if (method === 'initialize') {
    return jsonRpcResult(id, {
      protocolVersion: negotiateProtocolVersion(params?.protocolVersion),
      capabilities: {
        tools: { listChanged: false },
      },
      serverInfo: {
        name: `${storeConfig.name} Storefront MCP`,
        version: '1.1.0',
      },
    })
  }

  if (method === 'notifications/initialized' || method === 'notifications/cancelled') {
    return new Response(null, { status: 202, headers: AGENT_CORS_HEADERS })
  }

  if (method === 'ping') {
    return jsonRpcResult(id, {})
  }

  if (method === 'tools/list') {
    return jsonRpcResult(id, { tools: MCP_TOOLS })
  }

  if (method === 'tools/call') {
    const toolName = String(params?.name || '')
    const args = (params?.arguments || {}) as Record<string, unknown>

    if (toolName === 'get_store_info') {
      return toolJson(id, {
        name: storeConfig.name,
        companyName: storeConfig.companyName,
        url: baseUrl,
        defaultLocale: storeConfig.defaultLocale,
        supportedLocales: storeConfig.supportedLocales,
        defaultCurrency: storeConfig.defaultCurrency,
        supportedCurrencies: storeConfig.supportedCurrencies,
        capabilities: ['catalog', 'inventory', 'cart', 'checkout'],
        endpoints: {
          search: `${baseUrl}/.well-known/search?q={query}`,
          llmsTxt: `${baseUrl}/llms.txt`,
          openApi: `${baseUrl}/openapi.json`,
          aiCatalog: `${baseUrl}/.well-known/ai-catalog.json`,
          apiCatalog: `${baseUrl}/.well-known/api-catalog`,
          ucp: `${baseUrl}/.well-known/ucp`,
          acp: `${baseUrl}/.well-known/acp.json`,
          acpApi: `${baseUrl}/api/acp`,
          carts: `${baseUrl}/api/acp/carts`,
          checkoutSessions: `${baseUrl}/api/acp/checkout_sessions`,
        },
      })
    }

    if (toolName === 'list_collections') {
      const limit = Math.min(Math.max(Number(args.limit) || 25, 1), 100)
      try {
        const collections = await listAgentCollections(limit)
        const items = collections.map((c) => ({
          name: c.name,
          slug: c.slug,
          description: c.description || '',
          url: `${baseUrl}/collections/${c.slug}`,
        }))
        return toolJson(id, { collections: items })
      } catch {
        return toolJson(id, { collections: [], warning: 'Catalog backend unavailable' })
      }
    }

    if (toolName === 'search_products') {
      const query = typeof args.query === 'string' ? args.query.trim() : ''
      const category = typeof args.category === 'string' ? args.category.trim() : undefined
      const collection = typeof args.collection === 'string' ? args.collection.trim() : undefined
      const minPrice = typeof args.min_price === 'number' ? args.min_price : undefined
      const maxPrice = typeof args.max_price === 'number' ? args.max_price : undefined
      const limit = Math.min(Math.max(Number(args.limit) || 10, 1), 50)
      const targetCurrency =
        typeof args.currency === 'string' ? args.currency.toUpperCase() : storeConfig.defaultCurrency

      try {
        const { products, total } = await searchCatalogProducts({
          query,
          category,
          collection,
          minPrice,
          maxPrice,
          limit,
        })
        const items = products.map((p) => ({
          id: p.id,
          name: p.name,
          slug: p.slug,
          sku: p.sku,
          price: formatMoney(p.basePrice, { targetCurrency }),
          basePrice: p.basePrice,
          currency: targetCurrency,
          inStock: Boolean(
            p.inventory && ((p.inventory.quantity ?? 0) > 0 || p.inventory.allowBackorder),
          ),
          quantity: p.inventory?.quantity ?? null,
          url: `${baseUrl}/product/${p.slug}`,
        }))
        return toolJson(id, { total, products: items })
      } catch {
        return toolJson(id, { total: 0, products: [], warning: 'Catalog backend unavailable' })
      }
    }

    if (toolName === 'get_product') {
      const slug = typeof args.slug === 'string' ? args.slug.trim() : ''
      if (!slug) {
        return jsonRpcError(id, -32602, 'Missing required argument: slug')
      }
      const targetCurrency =
        typeof args.currency === 'string' ? args.currency.toUpperCase() : storeConfig.defaultCurrency

      try {
        const product = await client.getProduct(slug)
        if (!product) {
          return toolJson(id, { error: `Product not found for slug: ${slug}` }, true)
        }
        return toolJson(id, {
          id: product.id,
          sku: product.sku,
          name: product.name,
          slug: product.slug,
          description: (product.description || product.shortDescription || '').replace(/<[^>]*>/g, ''),
          price: formatMoney(product.basePrice, { targetCurrency }),
          basePrice: product.basePrice,
          inStock: Boolean(
            product.inventory &&
              ((product.inventory.quantity ?? 0) > 0 || product.inventory.allowBackorder),
          ),
          quantity: product.inventory?.quantity ?? null,
          variants: (product.variants ?? []).map((v) => ({
            id: v.id,
            sku: v.sku,
            name: v.name,
            price: formatMoney(v.price, { targetCurrency }),
          })),
          url: `${baseUrl}/product/${product.slug}`,
        })
      } catch {
        return toolJson(id, { error: 'Catalog backend unavailable' }, true)
      }
    }

    if (toolName === 'create_cart') {
      try {
        const items = Array.isArray(args.items) ? (args.items as AgentLineItemInput[]) : undefined
        const cart = await createAgentCart(items)
        return toolJson(id, formatAgentCart(cart, baseUrl))
      } catch (error) {
        return toolJson(
          id,
          { error: error instanceof Error ? error.message : 'Failed to create cart' },
          true,
        )
      }
    }

    if (toolName === 'get_cart') {
      const cartId = typeof args.cart_id === 'string' ? args.cart_id.trim() : ''
      if (!cartId) {
        return jsonRpcError(id, -32602, 'Missing required argument: cart_id')
      }
      try {
        const cart = await getAgentCart(cartId)
        if (!cart) {
          return toolJson(id, { error: `Cart not found: ${cartId}` }, true)
        }
        return toolJson(id, formatAgentCart(cart, baseUrl))
      } catch (error) {
        return toolJson(
          id,
          { error: error instanceof Error ? error.message : 'Failed to get cart' },
          true,
        )
      }
    }

    if (toolName === 'add_to_cart') {
      try {
        const cartId = typeof args.cart_id === 'string' ? args.cart_id.trim() : undefined
        const cart = await addAgentCartItem(cartId, {
          product_id: typeof args.product_id === 'string' ? args.product_id : undefined,
          slug: typeof args.slug === 'string' ? args.slug : undefined,
          variant_id: typeof args.variant_id === 'string' ? args.variant_id : undefined,
          quantity: typeof args.quantity === 'number' ? args.quantity : 1,
        })
        return toolJson(id, formatAgentCart(cart, baseUrl))
      } catch (error) {
        return toolJson(
          id,
          { error: error instanceof Error ? error.message : 'Failed to add to cart' },
          true,
        )
      }
    }

    if (toolName === 'update_cart_item') {
      const cartId = typeof args.cart_id === 'string' ? args.cart_id.trim() : ''
      const itemId = typeof args.item_id === 'string' ? args.item_id.trim() : ''
      const quantity = typeof args.quantity === 'number' ? args.quantity : Number.NaN
      if (!cartId || !itemId || !Number.isFinite(quantity)) {
        return jsonRpcError(id, -32602, 'Required arguments: cart_id, item_id, quantity')
      }
      try {
        const cart = await updateAgentCartItem(cartId, itemId, quantity)
        return toolJson(id, formatAgentCart(cart, baseUrl))
      } catch (error) {
        return toolJson(
          id,
          { error: error instanceof Error ? error.message : 'Failed to update cart item' },
          true,
        )
      }
    }

    if (toolName === 'remove_from_cart') {
      const cartId = typeof args.cart_id === 'string' ? args.cart_id.trim() : ''
      const itemId = typeof args.item_id === 'string' ? args.item_id.trim() : ''
      if (!cartId || !itemId) {
        return jsonRpcError(id, -32602, 'Required arguments: cart_id, item_id')
      }
      try {
        const cart = await removeAgentCartItem(cartId, itemId)
        return toolJson(id, formatAgentCart(cart, baseUrl))
      } catch (error) {
        return toolJson(
          id,
          { error: error instanceof Error ? error.message : 'Failed to remove cart item' },
          true,
        )
      }
    }

    if (toolName === 'create_checkout_session') {
      try {
        const [session, fulfillmentOptions] = await Promise.all([
          createAgentCheckoutSession({
            cart_id: typeof args.cart_id === 'string' ? args.cart_id : undefined,
            items: Array.isArray(args.items) ? (args.items as AgentLineItemInput[]) : undefined,
            buyer: args.buyer as AgentBuyerInput | undefined,
            fulfillment_address: args.fulfillment_address as AgentAddressInput | undefined,
          }),
          fetchAvailableFulfillmentOptions(),
        ])
        return toolJson(id, formatAgentCheckoutSession(session, baseUrl, undefined, fulfillmentOptions))
      } catch (error) {
        return toolJson(
          id,
          { error: error instanceof Error ? error.message : 'Failed to create checkout session' },
          true,
        )
      }
    }

    if (toolName === 'get_checkout_session') {
      const sessionId = typeof args.session_id === 'string' ? args.session_id.trim() : ''
      if (!sessionId) {
        return jsonRpcError(id, -32602, 'Missing required argument: session_id')
      }
      const session = await getAgentCheckoutSession(sessionId)
      if (!session) {
        return toolJson(id, { error: `Checkout session not found: ${sessionId}` }, true)
      }
      return toolJson(id, formatAgentCheckoutSession(session, baseUrl))
    }

    if (toolName === 'update_checkout_session') {
      const sessionId = typeof args.session_id === 'string' ? args.session_id.trim() : ''
      if (!sessionId) {
        return jsonRpcError(id, -32602, 'Missing required argument: session_id')
      }
      try {
        const updated = await updateAgentCheckoutSession(sessionId, {
          buyer: args.buyer as AgentBuyerInput | undefined,
          fulfillment_address: args.fulfillment_address as AgentAddressInput | undefined,
          shipping_method_id:
            typeof args.shipping_method_id === 'string' ? args.shipping_method_id : undefined,
        })
        return toolJson(id, formatAgentCheckoutSession(updated, baseUrl))
      } catch (error) {
        return toolJson(
          id,
          { error: error instanceof Error ? error.message : 'Failed to update checkout session' },
          true,
        )
      }
    }

    if (toolName === 'complete_checkout_session') {
      const sessionId = typeof args.session_id === 'string' ? args.session_id.trim() : ''
      if (!sessionId) {
        return jsonRpcError(id, -32602, 'Missing required argument: session_id')
      }
      try {
        const result = await completeAgentCheckoutSession(sessionId, baseUrl)
        return toolJson(id, {
          ...result.session,
          ...(result.order ? { order: result.order } : {}),
          requires_escalation: result.requires_escalation,
        })
      } catch (error) {
        return toolJson(
          id,
          { error: error instanceof Error ? error.message : 'Failed to complete checkout session' },
          true,
        )
      }
    }

    return jsonRpcError(id, -32601, `Unknown tool: ${toolName}`)
  }

  return jsonRpcError(id, -32601, `Method not found: ${String(method)}`)
}

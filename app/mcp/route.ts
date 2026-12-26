import { getSiteBaseUrl, storeConfig } from '@/config/store.config'
import { client } from '@/lib/client'
import { formatMoney } from '@/lib/money'

export const dynamic = 'force-dynamic'

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept, Mcp-Session-Id',
}

const MCP_TOOLS = [
  {
    name: 'search_products',
    description: `Search products in the ${storeConfig.name} catalog by keyword, category, or collection.`,
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Search keyword or product name' },
        category: { type: 'string', description: 'Optional category slug filter' },
        collection: { type: 'string', description: 'Optional collection slug filter' },
        limit: { type: 'integer', minimum: 1, maximum: 50, default: 10 },
        currency: { type: 'string', description: 'Display currency code (e.g. HUF, EUR, USD)' },
      },
    },
  },
  {
    name: 'get_product',
    description: 'Get details, price, stock availability, and URL for a product by slug.',
    inputSchema: {
      type: 'object',
      properties: {
        slug: { type: 'string', description: 'Product URL slug' },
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
    description: 'Get store metadata, supported locales, currencies, and discovery endpoints.',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
]

function jsonRpcResult(id: unknown, result: unknown) {
  return Response.json(
    { jsonrpc: '2.0', id: id ?? null, result },
    { status: 200, headers: CORS_HEADERS },
  )
}

function jsonRpcError(id: unknown, code: number, message: string, status = 200) {
  return Response.json(
    { jsonrpc: '2.0', id: id ?? null, error: { code, message } },
    { status, headers: CORS_HEADERS },
  )
}

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS_HEADERS })
}

export async function GET() {
  const baseUrl = getSiteBaseUrl()
  return Response.json(
    {
      name: `${storeConfig.name} Storefront MCP`,
      transport: 'streamable-http',
      endpoint: `${baseUrl}/mcp`,
      serverCard: `${baseUrl}/mcp/server-card`,
      protocolVersion: '2025-03-26',
    },
    { status: 200, headers: CORS_HEADERS },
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
      protocolVersion: '2025-03-26',
      capabilities: {
        tools: { listChanged: false },
      },
      serverInfo: {
        name: `${storeConfig.name} Storefront MCP`,
        version: '1.0.0',
      },
    })
  }

  if (method === 'notifications/initialized') {
    return new Response(null, { status: 202, headers: CORS_HEADERS })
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
      const payload = {
        name: storeConfig.name,
        companyName: storeConfig.companyName,
        url: baseUrl,
        defaultLocale: storeConfig.defaultLocale,
        supportedLocales: storeConfig.supportedLocales,
        defaultCurrency: storeConfig.defaultCurrency,
        supportedCurrencies: storeConfig.supportedCurrencies,
        endpoints: {
          search: `${baseUrl}/.well-known/search?q={query}`,
          llmsTxt: `${baseUrl}/llms.txt`,
          openApi: `${baseUrl}/openapi.json`,
          aiCatalog: `${baseUrl}/.well-known/ai-catalog.json`,
          apiCatalog: `${baseUrl}/.well-known/api-catalog`,
          ucp: `${baseUrl}/.well-known/ucp`,
          acp: `${baseUrl}/.well-known/acp.json`,
        },
      }
      return jsonRpcResult(id, {
        content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }],
      })
    }

    if (toolName === 'list_collections') {
      const limit = Math.min(Math.max(Number(args.limit) || 25, 1), 100)
      try {
        const collections = await client.getCollections({ page: 1, limit })
        const items = collections.map((c) => ({
          name: c.name,
          slug: c.slug,
          description: c.description || '',
          url: `${baseUrl}/collections/${c.slug}`,
        }))
        return jsonRpcResult(id, {
          content: [{ type: 'text', text: JSON.stringify({ collections: items }, null, 2) }],
        })
      } catch {
        return jsonRpcResult(id, {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ collections: [], warning: 'Catalog backend unavailable' }),
            },
          ],
          isError: false,
        })
      }
    }

    if (toolName === 'search_products') {
      const query = typeof args.query === 'string' ? args.query.trim() : ''
      const category = typeof args.category === 'string' ? args.category.trim() : undefined
      const collection = typeof args.collection === 'string' ? args.collection.trim() : undefined
      const limit = Math.min(Math.max(Number(args.limit) || 10, 1), 50)
      const targetCurrency =
        typeof args.currency === 'string' ? args.currency.toUpperCase() : storeConfig.defaultCurrency

      try {
        const products = await client.getProducts(
          { page: 1, limit },
          {
            ...(category ? { category } : {}),
            ...(collection ? { collection } : {}),
            ...(query ? { tags: [query] } : {}),
            isActive: true,
          },
        )
        const items = products.map((p) => ({
          name: p.name,
          slug: p.slug,
          sku: p.sku,
          price: formatMoney(p.basePrice, { targetCurrency }),
          currency: targetCurrency,
          inStock: Boolean(
            p.inventory && ((p.inventory.quantity ?? 0) > 0 || p.inventory.allowBackorder),
          ),
          url: `${baseUrl}/product/${p.slug}`,
        }))
        return jsonRpcResult(id, {
          content: [{ type: 'text', text: JSON.stringify({ products: items }, null, 2) }],
        })
      } catch {
        return jsonRpcResult(id, {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ products: [], warning: 'Catalog backend unavailable' }),
            },
          ],
          isError: false,
        })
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
          return jsonRpcResult(id, {
            content: [{ type: 'text', text: `Product not found for slug: ${slug}` }],
            isError: true,
          })
        }
        const details = {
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
          url: `${baseUrl}/product/${product.slug}`,
        }
        return jsonRpcResult(id, {
          content: [{ type: 'text', text: JSON.stringify(details, null, 2) }],
        })
      } catch {
        return jsonRpcResult(id, {
          content: [{ type: 'text', text: 'Catalog backend unavailable' }],
          isError: true,
        })
      }
    }

    return jsonRpcError(id, -32601, `Unknown tool: ${toolName}`)
  }

  return jsonRpcError(id, -32601, `Method not found: ${String(method)}`)
}

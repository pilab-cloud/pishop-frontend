import { getSiteBaseUrl, storeConfig } from '@/config/store.config'
import { ACP_PROTOCOL_VERSION, AGENT_CORS_HEADERS } from '@/lib/agent-readiness/commerce'

export const dynamic = 'force-dynamic'

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: AGENT_CORS_HEADERS })
}

export async function GET() {
  const baseUrl = getSiteBaseUrl()
  const currency = storeConfig.defaultCurrency.toLowerCase()

  const checkoutSessionPost = {
    summary: 'Create an ACP/UCP checkout session from a cart_id or items list',
    operationId: 'createAcpCheckoutSession',
    requestBody: {
      required: true,
      content: {
        'application/json': {
          schema: {
            type: 'object',
            properties: {
              cart_id: { type: 'string' },
              items: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    product_id: { type: 'string' },
                    slug: { type: 'string' },
                    variant_id: { type: 'string' },
                    quantity: { type: 'integer', minimum: 1 },
                  },
                },
              },
              buyer: {
                type: 'object',
                properties: {
                  email: { type: 'string', format: 'email' },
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
      },
    },
    'x-payment-info': {
      offers: [
        {
          intent: 'charge',
          method: 'stripe',
          amount: null,
          currency,
          description: `Dynamic cart checkout via Stripe / Revolut Pay (${storeConfig.supportedCurrencies.join('/')})`,
        },
      ],
    },
    responses: {
      '201': { description: 'Checkout session created with totals and continue_url' },
      '400': { description: 'Invalid request payload or unknown product' },
    },
  }

  const spec = {
    openapi: '3.1.0',
    info: {
      title: `${storeConfig.name} Storefront & Agent Commerce API`,
      version: '1.1.0',
      description: `Machine-readable storefront discovery, search, MCP, ACP (${ACP_PROTOCOL_VERSION}), and UCP agentic commerce API for ${storeConfig.name}.`,
    },
    servers: [{ url: baseUrl }],
    'x-service-info': {
      categories: ['ecommerce', 'retail', 'catalog', 'cart', 'checkout', 'agent-tools'],
      locales: storeConfig.supportedLocales,
      currencies: storeConfig.supportedCurrencies,
    },
    paths: {
      '/api/health': {
        get: {
          summary: 'Health check',
          operationId: 'getHealth',
          responses: { '200': { description: 'Storefront is healthy' } },
        },
      },
      '/.well-known/search': {
        get: {
          summary: 'Search for Agents (Markdown)',
          operationId: 'searchForAgents',
          parameters: [
            {
              name: 'q',
              in: 'query',
              required: true,
              schema: { type: 'string' },
              description: 'Search keyword or natural-language query',
            },
          ],
          responses: {
            '200': {
              description: 'Search results formatted as Markdown',
              content: { 'text/markdown': { schema: { type: 'string' } } },
            },
          },
        },
      },
      '/mcp': {
        post: {
          summary: 'Streamable HTTP MCP endpoint (JSON-RPC 2.0: catalog, inventory, cart, checkout tools)',
          operationId: 'invokeMcp',
          responses: { '200': { description: 'JSON-RPC 2.0 response' } },
        },
      },
      '/api/acp': {
        get: {
          summary: 'ACP / UCP service status and endpoint index',
          operationId: 'getAcpIndex',
          responses: { '200': { description: 'ACP/UCP endpoint index' } },
        },
      },
      '/api/acp/carts': {
        post: {
          summary: 'Create a shopping cart (optionally with initial items)',
          operationId: 'createAgentCart',
          responses: { '201': { description: 'Created cart with totals and links' } },
        },
      },
      '/api/acp/carts/{id}': {
        get: {
          summary: 'Retrieve a shopping cart by ID',
          operationId: 'getAgentCart',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: {
            '200': { description: 'Cart details and totals' },
            '404': { description: 'Cart not found' },
          },
        },
      },
      '/api/acp/carts/{id}/items': {
        post: {
          summary: 'Add a product to a shopping cart by product_id or slug',
          operationId: 'addAgentCartItem',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { '200': { description: 'Updated cart' } },
        },
      },
      '/api/acp/carts/{id}/items/{itemId}': {
        patch: {
          summary: 'Update line item quantity in a shopping cart',
          operationId: 'updateAgentCartItem',
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
            { name: 'itemId', in: 'path', required: true, schema: { type: 'string' } },
          ],
          responses: { '200': { description: 'Updated cart' } },
        },
        delete: {
          summary: 'Remove a line item from a shopping cart',
          operationId: 'removeAgentCartItem',
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
            { name: 'itemId', in: 'path', required: true, schema: { type: 'string' } },
          ],
          responses: { '200': { description: 'Updated cart' } },
        },
      },
      '/api/acp/checkout_sessions': {
        post: checkoutSessionPost,
      },
      '/api/acp/checkout-sessions': {
        post: {
          ...checkoutSessionPost,
          operationId: 'createUcpCheckoutSession',
          summary: 'Create a UCP checkout session (kebab-case alias of /api/acp/checkout_sessions)',
        },
      },
      '/api/acp/checkout_sessions/{id}': {
        get: {
          summary: 'Retrieve an ACP/UCP checkout session',
          operationId: 'getAcpCheckoutSession',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: {
            '200': { description: 'Checkout session state' },
            '404': { description: 'Checkout session not found' },
          },
        },
        post: {
          summary: 'Update buyer or shipping details on an ACP/UCP checkout session',
          operationId: 'updateAcpCheckoutSession',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { '200': { description: 'Updated checkout session' } },
        },
      },
      '/api/acp/checkout_sessions/{id}/complete': {
        post: {
          summary: 'Complete a checkout session or return continue_url for 3DS/payment handoff',
          operationId: 'completeAcpCheckoutSession',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { '200': { description: 'Completed order or payment handoff instructions' } },
        },
      },
      '/api/acp/checkout_sessions/{id}/cancel': {
        post: {
          summary: 'Cancel an active checkout session',
          operationId: 'cancelAcpCheckoutSession',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { '200': { description: 'Canceled checkout session' } },
        },
      },
      '/api/acp/orders/{id}': {
        get: {
          summary: 'Look up order status by order ID or order number',
          operationId: 'getAgentOrder',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: {
            '200': { description: 'Order status summary' },
            '404': { description: 'Order not found' },
          },
        },
      },
      '/api/x402/catalog-export': {
        get: {
          summary: 'Structured full catalog export (x402-gated when configured)',
          operationId: 'exportCatalogX402',
          'x-payment-info': {
            offers: [
              {
                intent: 'charge',
                method: 'stripe',
                amount: '500',
                currency: 'usd',
                description: 'One-time full catalog export snapshot',
              },
            ],
          },
          responses: {
            '200': { description: 'Catalog snapshot' },
            '402': { description: 'Payment Required (x402 v2 PAYMENT-REQUIRED header)' },
            '501': { description: 'x402 wallet not configured' },
          },
        },
      },
    },
  }

  return new Response(JSON.stringify(spec, null, 2), {
    status: 200,
    headers: {
      ...AGENT_CORS_HEADERS,
      'Content-Type': 'application/openapi+json; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  })
}

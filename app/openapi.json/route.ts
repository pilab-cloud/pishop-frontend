import { getSiteBaseUrl, storeConfig } from '@/config/store.config'

export const dynamic = 'force-dynamic'

export async function GET() {
  const baseUrl = getSiteBaseUrl()
  const currency = storeConfig.defaultCurrency.toLowerCase()

  const spec = {
    openapi: '3.1.0',
    info: {
      title: `${storeConfig.name} Storefront & Agent API`,
      version: '1.0.0',
      description: `Machine-readable storefront discovery, search, MCP, and agentic commerce API for ${storeConfig.name}.`,
    },
    servers: [{ url: baseUrl }],
    'x-service-info': {
      categories: ['ecommerce', 'retail', 'catalog', 'agent-tools'],
      locales: storeConfig.supportedLocales,
      currencies: storeConfig.supportedCurrencies,
    },
    paths: {
      '/api/health': {
        get: {
          summary: 'Health check',
          operationId: 'getHealth',
          responses: {
            '200': { description: 'Storefront is healthy' },
          },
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
              content: {
                'text/markdown': { schema: { type: 'string' } },
              },
            },
          },
        },
      },
      '/mcp': {
        post: {
          summary: 'Streamable HTTP MCP endpoint (JSON-RPC 2.0)',
          operationId: 'invokeMcp',
          responses: {
            '200': { description: 'JSON-RPC 2.0 response' },
          },
        },
      },
      '/api/acp/checkout_sessions': {
        post: {
          summary: 'Create an ACP checkout session',
          operationId: 'createAcpCheckoutSession',
          'x-payment-info': {
            offers: [
              {
                intent: 'charge',
                method: 'stripe',
                amount: null,
                currency,
                description: `Dynamic cart checkout via Stripe (${storeConfig.supportedCurrencies.join('/')})`,
              },
            ],
          },
          responses: {
            '200': { description: 'Checkout session descriptor' },
            '501': { description: 'Checkout delegation not enabled on this storefront instance' },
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
      'Content-Type': 'application/openapi+json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'public, max-age=3600',
    },
  })
}

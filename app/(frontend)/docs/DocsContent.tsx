import { BreadcrumbBar } from '@/components/products/breadcrumb-bar'
import { getSiteBaseUrl, storeConfig } from '@/config/store.config'

const MCP_TOOLS = [
  'search_products',
  'get_product',
  'list_collections',
  'get_store_info',
  'create_cart',
  'get_cart',
  'add_to_cart',
  'update_cart_item',
  'remove_from_cart',
  'create_checkout_session',
  'get_checkout_session',
  'update_checkout_session',
  'complete_checkout_session',
]

export function DocsContent() {
  const baseUrl = getSiteBaseUrl()

  const discoveryLinks = [
    { label: 'LLM Overview', url: `${baseUrl}/llms.txt`, desc: 'Concise agent & LLM entrypoint' },
    { label: 'Full LLM Reference', url: `${baseUrl}/llms-full.txt`, desc: 'Detailed protocol guide & catalog snapshot' },
    { label: 'MCP Server Endpoint (POST)', url: `${baseUrl}/mcp`, desc: 'Streamable HTTP JSON-RPC 2.0 MCP server (13 tools, no auth)' },
    { label: 'MCP Server Card', url: `${baseUrl}/mcp/server-card`, desc: 'SEP-2127 MCP server card' },
    { label: 'ACP Discovery', url: `${baseUrl}/.well-known/acp.json`, desc: 'Agentic Commerce Protocol (v2026-04-17)' },
    { label: 'UCP Profile', url: `${baseUrl}/.well-known/ucp`, desc: 'Universal Commerce Protocol (v2026-08-25, REST + MCP)' },
    { label: 'OpenAPI 3.1 Spec', url: `${baseUrl}/openapi.json`, desc: 'Full REST schema for carts, checkout & orders' },
    { label: 'Agent Search (Markdown)', url: `${baseUrl}/.well-known/search?q=ThinkPad`, desc: 'Full-text catalog search in Markdown' },
    { label: 'AI Catalog (ARD)', url: `${baseUrl}/.well-known/ai-catalog.json`, desc: 'Agentic Resource Discovery manifest' },
    { label: 'API Catalog (RFC 9727)', url: `${baseUrl}/.well-known/api-catalog`, desc: 'Linkset API catalog' },
  ]

  const restEndpoints = [
    { method: 'GET', path: '/api/acp', desc: 'Service status & live endpoint directory' },
    { method: 'POST', path: '/api/acp/carts', desc: 'Create a shopping cart (optionally with initial items)' },
    { method: 'GET', path: '/api/acp/carts/{id}', desc: 'Retrieve cart items, totals & checkout links' },
    { method: 'POST', path: '/api/acp/carts/{id}/items', desc: 'Add a product by slug or product_id' },
    { method: 'PATCH / DELETE', path: '/api/acp/carts/{id}/items/{itemId}', desc: 'Update quantity or remove a cart item' },
    { method: 'POST', path: '/api/acp/checkout_sessions', desc: 'Create ACP checkout session (UCP alias: /api/acp/checkout-sessions)' },
    { method: 'GET / POST / PATCH', path: '/api/acp/checkout_sessions/{id}', desc: 'Inspect or update buyer & fulfillment address' },
    { method: 'POST', path: '/api/acp/checkout_sessions/{id}/complete', desc: 'Finalize order or receive continue_url for 3DS / Stripe / Revolut Pay' },
    { method: 'POST', path: '/api/acp/checkout_sessions/{id}/cancel', desc: 'Cancel checkout session' },
    { method: 'GET', path: '/api/acp/orders/{id}', desc: 'Look up order status by order ID or order number' },
  ]

  return (
    <>
      <BreadcrumbBar
        segments={[
          {
            name: 'Docs',
            href: '/docs',
          },
        ]}
      />
      <div className="mx-auto max-w-[960px] px-5 py-10 space-y-10">
        <header className="space-y-3">
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            {storeConfig.name} — Agent &amp; API Documentation
          </h1>
          <p className="text-base text-muted-foreground">
            Machine-readable discovery, Model Context Protocol (MCP), Agentic Commerce Protocol
            (ACP), and Universal Commerce Protocol (UCP) endpoints for searching products, checking
            live stock, managing shopping carts, and initiating checkout.
          </p>
        </header>

        <section className="space-y-4">
          <h2 className="text-xl font-semibold text-foreground">Discovery &amp; Protocols</h2>
          <div className="divide-y divide-border border border-border bg-card">
            {discoveryLinks.map((item) => (
              <div
                key={item.url}
                className="flex flex-col gap-1 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="font-medium text-foreground">{item.label}</div>
                  <div className="text-sm text-muted-foreground">{item.desc}</div>
                </div>
                <a
                  href={item.url}
                  className="font-mono text-sm text-primary underline underline-offset-4 break-all"
                >
                  {item.url}
                </a>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-semibold text-foreground">
            MCP Server (ChatGPT / Claude / Agent Connectors)
          </h2>
          <p className="text-sm text-muted-foreground">
            Connect directly via Streamable HTTP (JSON-RPC 2.0, no authentication required for guest
            shopping):
          </p>
          <pre className="overflow-x-auto border border-border bg-muted p-4 font-mono text-sm text-foreground">
            {`POST ${baseUrl}/mcp`}
          </pre>
          <div className="flex flex-wrap gap-2">
            {MCP_TOOLS.map((tool) => (
              <code
                key={tool}
                className="border border-border bg-muted px-2.5 py-1 font-mono text-xs text-foreground"
              >
                {tool}
              </code>
            ))}
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-semibold text-foreground">ACP &amp; UCP REST API</h2>
          <div className="divide-y divide-border border border-border bg-card">
            {restEndpoints.map((ep) => (
              <div key={`${ep.method}-${ep.path}`} className="p-4 space-y-1">
                <div className="flex flex-wrap items-center gap-2 font-mono text-sm">
                  <span className="bg-primary/10 px-2 py-0.5 font-semibold text-primary">
                    {ep.method}
                  </span>
                  <span className="text-foreground">{ep.path}</span>
                </div>
                <p className="text-sm text-muted-foreground">{ep.desc}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-semibold text-foreground">Quickstart Example</h2>
          <pre className="overflow-x-auto border border-border bg-muted p-4 font-mono text-xs text-foreground">
{`# 1. Create a cart with a product slug
curl -X POST ${baseUrl}/api/acp/carts \\
  -H "Content-Type: application/json" \\
  -d '{"items":[{"slug":"laptop-lenovo-thinkpad-x1-carbon-g10-16gb-15241051","quantity":1}]}'

# 2. Create an ACP / UCP checkout session (returns totals, shipping options & continue_url)
curl -X POST ${baseUrl}/api/acp/checkout_sessions \\
  -H "Content-Type: application/json" \\
  -d '{"items":[{"slug":"laptop-lenovo-thinkpad-x1-carbon-g10-16gb-15241051","quantity":1}],"buyer":{"email":"buyer@example.com"}}'`}
          </pre>
        </section>
      </div>
    </>
  )
}

import { getSiteBaseUrl, storeConfig } from '@/config/store.config'
import { createHash } from 'crypto'

export interface AgentSkillDefinition {
  name: string
  type: 'skill-md'
  description: string
  representativeQueries: string[]
  content: (baseUrl: string) => string
}

export const AGENT_SKILLS: AgentSkillDefinition[] = [
  {
    name: 'catalog-search',
    type: 'skill-md',
    description: `Search products, collections, and guides in the ${storeConfig.name} catalog via Markdown search or MCP.`,
    representativeQueries: [
      `search products on ${storeConfig.name}`,
      'find laptops or headphones under a price limit',
      'list available product collections',
    ],
    content: (baseUrl) => `# Catalog Search Skill (${storeConfig.name})

Search products, collections, and store guides in a single request instead of crawling HTML pages.

## Endpoints

- **Search for Agents (Markdown):** \`GET ${baseUrl}/.well-known/search?q={query}\`
- **MCP Tool:** \`search_products\` via \`POST ${baseUrl}/mcp\`
- **HTML Search (localized):** \`GET ${baseUrl}/search?q={query}\` (HU) or \`${baseUrl}/en/search?q={query}\` (EN)

## Example

\`\`\`http
GET /.well-known/search?q=laptop HTTP/1.1
Host: ${new URL(baseUrl).host}
Accept: text/markdown
\`\`\`

Returns \`Content-Type: text/markdown; charset=utf-8\` starting with \`# Search results\` and header \`Accept-Query: q\`.

## Supported Locales & Currencies

- Locales: ${storeConfig.supportedLocales.join(', ')} (default: \`${storeConfig.defaultLocale}\`)
- Currencies: ${storeConfig.supportedCurrencies.join(', ')} (default: \`${storeConfig.defaultCurrency}\`)
`,
  },
  {
    name: 'product-lookup',
    type: 'skill-md',
    description: `Fetch structured product details, pricing, stock levels, and open-box offers from ${storeConfig.name}.`,
    representativeQueries: [
      'get price and stock availability for a product slug',
      'check open-box resale offers for a product',
      'retrieve markdown product specifications',
    ],
    content: (baseUrl) => `# Product Lookup Skill (${storeConfig.name})

Retrieve accurate product pricing, inventory status, SKU, and specifications as clean Markdown or structured MCP JSON.

## Markdown Content Negotiation

Send \`Accept: text/markdown\` to any product or collection URL:

\`\`\`http
GET /product/{slug} HTTP/1.1
Host: ${new URL(baseUrl).host}
Accept: text/markdown
\`\`\`

## MCP Tool

Call \`get_product\` on \`POST ${baseUrl}/mcp\` with \`{ "slug": "<product-slug>" }\` using JSON-RPC 2.0.

## Pricing Semantics

- GraphQL / backend \`Money.amount\` uses integer minor units (e.g., \`39900\` for \`399.00\`).
- Markdown, Schema.org JSON-LD, and MCP responses format prices in major currency units with explicit ISO 4217 currency codes.
`,
  },
  {
    name: 'agentic-checkout',
    type: 'skill-md',
    description: `Execute cart and checkout flows via ACP, UCP, or MCP tools on ${storeConfig.name}.`,
    representativeQueries: [
      'add a product to cart and create a checkout session',
      'discover ACP and UCP checkout endpoints',
      'check supported payment methods and currencies',
      'track an existing order status',
    ],
    content: (baseUrl) => `# Agentic Cart & Checkout Skill (${storeConfig.name})

Create shopping carts, manage items, and initiate checkout sessions via ACP/UCP REST endpoints or MCP tools.

## Discovery Documents

- **ACP Discovery Document:** \`${baseUrl}/.well-known/acp.json\`
- **UCP Business Profile:** \`${baseUrl}/.well-known/ucp\` (alias: \`${baseUrl}/.well-known/ucp.json\`)
- **OpenAPI 3.1 + MPP:** \`${baseUrl}/openapi.json\`
- **API Catalog (RFC 9727):** \`${baseUrl}/.well-known/api-catalog\`
- **AI Catalog (ARD v0.9):** \`${baseUrl}/.well-known/ai-catalog.json\`

## Live Cart & Checkout REST Endpoints (\`${baseUrl}/api/acp\`)

- \`POST /api/acp/carts\` — create a cart (optionally with \`items: [{ slug | product_id, quantity }]\`)
- \`GET /api/acp/carts/{id}\` — inspect cart items and totals
- \`POST /api/acp/carts/{id}/items\` — add an item to a cart
- \`PATCH / DELETE /api/acp/carts/{id}/items/{itemId}\` — update quantity or remove item
- \`POST /api/acp/checkout_sessions\` (UCP alias: \`POST /api/acp/checkout-sessions\`) — create checkout session from \`cart_id\` or \`items\`
- \`GET / POST / PATCH /api/acp/checkout_sessions/{id}\` — inspect or update buyer/shipping details
- \`POST /api/acp/checkout_sessions/{id}/complete\` — finalize order or receive \`continue_url\` for interactive 3DS/Stripe/Revolut Pay handoff
- \`POST /api/acp/checkout_sessions/{id}/cancel\` — cancel session

## Live MCP Tools (\`POST ${baseUrl}/mcp\`)

\`create_cart\`, \`get_cart\`, \`add_to_cart\`, \`update_cart_item\`, \`remove_from_cart\`, \`create_checkout_session\`, \`get_checkout_session\`, \`update_checkout_session\`, \`complete_checkout_session\`.

## Human Order Tracking

Customers can track orders and submit return/replacement requests at \`${baseUrl}/account/orders\`.
`,
  },
]

export function getSkillByName(name: string): AgentSkillDefinition | undefined {
  return AGENT_SKILLS.find((skill) => skill.name === name)
}

export function renderSkillMarkdown(skill: AgentSkillDefinition, baseUrl = getSiteBaseUrl()): {
  body: string
  digest: string
} {
  const body = skill.content(baseUrl)
  const hex = createHash('sha256').update(body, 'utf8').digest('hex')
  return {
    body,
    digest: `sha256:${hex}`,
  }
}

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
    description: `Discover ${storeConfig.name} commerce protocol metadata (UCP, ACP, MPP, OpenAPI) for checkout and order flows.`,
    representativeQueries: [
      'discover checkout protocol capabilities',
      'check supported payment methods and currencies',
      'track an existing order status',
    ],
    content: (baseUrl) => `# Agentic Checkout Discovery Skill (${storeConfig.name})

Discover checkout, cart, order, and payment capabilities exposed by ${storeConfig.name}.

## Discovery Documents

- **OpenAPI 3.1 + MPP:** \`${baseUrl}/openapi.json\`
- **UCP Business Profile:** \`${baseUrl}/.well-known/ucp\`
- **ACP Discovery Document:** \`${baseUrl}/.well-known/acp.json\`
- **API Catalog (RFC 9727):** \`${baseUrl}/.well-known/api-catalog\`
- **AI Catalog (ARD v0.9):** \`${baseUrl}/.well-known/ai-catalog.json\`

## Human Order Tracking

Customers can track orders and submit return/replacement requests at \`${baseUrl}/account/orders\` (or \`${baseUrl}/en/account/orders\`).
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

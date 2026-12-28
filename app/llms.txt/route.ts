import { getSiteBaseUrl, storeConfig } from '@/config/store.config'
import { listAgentCollections } from '@/lib/agent-readiness/commerce'

export const dynamic = 'force-dynamic'

export async function GET() {
  const baseUrl = getSiteBaseUrl()
  const lines: string[] = [
    `# ${storeConfig.name}`,
    '',
    `> Modular, multilingual (${storeConfig.supportedLocales.join('/')}) and multi-currency (${storeConfig.supportedCurrencies.join('/')}) e-commerce storefront serving Hungary and Europe. Supports MCP, ACP, and UCP agentic shopping (catalog search, inventory lookup, cart management, and checkout session creation).`,
    '',
    `Base URL: ${baseUrl}/`,
    '',
    '## Key Pages',
    '',
    `- [Home](${baseUrl}/): Storefront homepage`,
    `- [About](${baseUrl}/about): Company background, Budapest fulfillment, and shipping`,
    `- [Blog](${baseUrl}/blog): News, product guides, and articles`,
    `- [Contact](${baseUrl}/contact): Customer support and partnership contact`,
    `- [Docs & Agent API](${baseUrl}/docs): Human and machine integration reference (MCP, ACP, UCP)`,
    '',
    '## Agent & API Discovery',
    '',
    `- [Full LLM Context](${baseUrl}/llms-full.txt): Detailed protocol reference, endpoint examples, and live catalog snapshot`,
    `- [Search for Agents](${baseUrl}/.well-known/search?q={query}): Site-wide full-text Markdown product search`,
    `- [MCP Endpoint](${baseUrl}/mcp): Streamable HTTP JSON-RPC 2.0 MCP server (catalog, stock, cart, checkout — no auth required)`,
    `- [MCP Server Card](${baseUrl}/mcp/server-card): SEP-2127 MCP discovery card`,
    `- [ACP Discovery](${baseUrl}/.well-known/acp.json): Agentic Commerce Protocol discovery (v2026-04-17, guest checkout enabled)`,
    `- [UCP Profile](${baseUrl}/.well-known/ucp): Universal Commerce Protocol business profile (v2026-08-25, alias: ${baseUrl}/.well-known/ucp.json)`,
    `- [OpenAPI 3.1](${baseUrl}/openapi.json): Full OpenAPI contract covering carts, checkout sessions, and orders`,
    `- [AI Catalog / ARD](${baseUrl}/.well-known/ai-catalog.json): Agentic Resource Discovery manifest (v0.9)`,
    `- [API Catalog](${baseUrl}/.well-known/api-catalog): RFC 9727 linkset catalog`,
    `- [Agent Skills Index](${baseUrl}/.well-known/agent-skills/index.json): Discoverable SKILL.md manifests`,
    `- [Sitemap Index](${baseUrl}/sitemap.xml): XML sitemap index (pages, posts, collections, products)`,
    '',
    '## Agentic Shopping Quickstart (No Auth Required)',
    '',
    `- **MCP (\`POST ${baseUrl}/mcp\`):** Connect as an MCP server to access 13 tools: \`search_products\`, \`get_product\`, \`list_collections\`, \`get_store_info\`, \`create_cart\`, \`get_cart\`, \`add_to_cart\`, \`update_cart_item\`, \`remove_from_cart\`, \`create_checkout_session\`, \`get_checkout_session\`, \`update_checkout_session\`, \`complete_checkout_session\`.`,
    `- **ACP / UCP REST (\`${baseUrl}/api/acp\`):**`,
    `  - \`POST ${baseUrl}/api/acp/carts\` — create cart with \`{ "items": [{ "slug": "<product-slug>", "quantity": 1 }] }\``,
    `  - \`POST ${baseUrl}/api/acp/carts/{id}/items\` — add an item to an existing cart`,
    `  - \`POST ${baseUrl}/api/acp/checkout_sessions\` (UCP alias: \`/api/acp/checkout-sessions\`) — create checkout session from \`cart_id\` or \`items\`, returning totals, shipping options (\`dpd\`, \`dpd-pickup\`, \`foxpost\`, \`foxpost-home\`), and \`continue_url\` for interactive Stripe / Revolut Pay completion`,
    `  - \`GET / POST / PATCH ${baseUrl}/api/acp/checkout_sessions/{id}\` — inspect or update buyer & fulfillment address`,
    `  - \`POST ${baseUrl}/api/acp/checkout_sessions/{id}/complete\` — finalize order or receive payment handoff \`continue_url\``,
  ]

  try {
    const collections = await listAgentCollections(12)
    if (collections.length > 0) {
      lines.push('', '## Product Collections', '')
      for (const col of collections) {
        lines.push(`- [${col.name}](${baseUrl}/collections/${col.slug})${col.description ? `: ${col.description}` : ''}`)
      }
    }
  } catch {
    // Gracefully omit live collections when backend is unreachable
  }

  lines.push(
    '',
    '## Content Usage Policy',
    '',
    'Any public storefront page supports `Accept: text/markdown` content negotiation with `Vary: Accept`.',
    `AI search and live shopping retrieval are permitted; AI model training is ${storeConfig.aiPolicy.allowTraining ? 'permitted' : 'disallowed'}. See ${baseUrl}/robots.txt for exact rules.`,
    '',
  )

  return new Response(lines.join('\n'), {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  })
}

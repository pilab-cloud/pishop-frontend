import { getSiteBaseUrl, storeConfig } from '@/config/store.config'
import { client } from '@/lib/client'

export const dynamic = 'force-dynamic'

export async function GET() {
  const baseUrl = getSiteBaseUrl()
  const lines: string[] = [
    `# ${storeConfig.name}`,
    '',
    `> Modular, multilingual (${storeConfig.supportedLocales.join('/')}) and multi-currency (${storeConfig.supportedCurrencies.join('/')}) e-commerce storefront serving Hungary and Europe.`,
    '',
    `Base URL: ${baseUrl}/`,
    '',
    '## Key Pages',
    '',
    `- [Home](${baseUrl}/): Storefront homepage`,
    `- [About](${baseUrl}/about): Company background, Budapest fulfillment, and shipping`,
    `- [Blog](${baseUrl}/blog): News, product guides, and articles`,
    `- [Contact](${baseUrl}/contact): Customer support and partnership contact`,
    `- [Docs & Agent API](${baseUrl}/docs): Human and machine integration overview`,
    '',
    '## Agent & API Discovery',
    '',
    `- [Full LLM Context](${baseUrl}/llms-full.txt): Detailed storefront overview, endpoints, and catalog snapshot`,
    `- [Search for Agents](${baseUrl}/.well-known/search?q={query}): Site-wide Markdown search endpoint`,
    `- [AI Catalog / ARD](${baseUrl}/.well-known/ai-catalog.json): Agentic Resource Discovery manifest (v0.9)`,
    `- [API Catalog](${baseUrl}/.well-known/api-catalog): RFC 9727 linkset catalog`,
    `- [MCP Server Card](${baseUrl}/mcp/server-card): SEP-2127 MCP discovery card`,
    `- [OpenAPI 3.1](${baseUrl}/openapi.json): OpenAPI contract with MPP payment discovery metadata`,
    `- [Agent Skills Index](${baseUrl}/.well-known/agent-skills/index.json): Discoverable SKILL.md manifests`,
    `- [UCP Profile](${baseUrl}/.well-known/ucp): Universal Commerce Protocol business profile`,
    `- [ACP Discovery](${baseUrl}/.well-known/acp.json): Agentic Commerce Protocol discovery metadata`,
    `- [Sitemap Index](${baseUrl}/sitemap.xml): XML sitemap index (pages, posts, collections, products)`,
  ]

  try {
    const collections = await client.getCollections({ page: 1, limit: 12 })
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
    `AI search and live retrieval are permitted; AI model training is ${storeConfig.aiPolicy.allowTraining ? 'permitted' : 'disallowed'}. See ${baseUrl}/robots.txt for exact rules.`,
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

import { bcp47Locale, getSiteBaseUrl, storeConfig } from '@/config/store.config'
import { listAgentCollections } from '@/lib/agent-readiness/commerce'
import { client } from '@/lib/client'
import { HIDDEN_PRODUCT_TAG } from '@/lib/constants'
import { formatMoney } from '@/lib/money'
import config from '@payload-config'
import { getPayload } from 'payload'

export const dynamic = 'force-dynamic'

export async function GET() {
  const baseUrl = getSiteBaseUrl()
  const lines: string[] = [
    `# ${storeConfig.name} — Full LLM Reference`,
    '',
    `Operator: ${storeConfig.companyName}`,
    `Base URL: ${baseUrl}/`,
    `Default locale: ${storeConfig.defaultLocale} (${bcp47Locale(storeConfig.defaultLocale)})`,
    `Supported locales: ${storeConfig.supportedLocales.map((l) => `${l} (${bcp47Locale(l)})`).join(', ')}`,
    `Default currency: ${storeConfig.defaultCurrency}`,
    `Supported currencies: ${storeConfig.supportedCurrencies.join(', ')}`,
    '',
    '## Localization URL Strategy',
    '',
    `- Default locale (\`${storeConfig.defaultLocale}\`) uses unprefixed paths (e.g. \`${baseUrl}/about\`, \`${baseUrl}/product/<slug>\`).`,
    '- Additional locales use a path prefix (e.g. `/en/about`, `/en/product/<slug>`).',
    '- Explicit default locale prefixes (e.g. `/hu/about`) redirect permanently (308) to the unprefixed canonical URL.',
    '',
    '## Markdown Negotiation & Search',
    '',
    '- Send `Accept: text/markdown` to any storefront HTML page to receive Markdown with YAML front-matter and `Vary: Accept`.',
    `- Query \`GET ${baseUrl}/.well-known/search?q={query}\` for Markdown search results with \`Accept-Query: q\`.`,
    '',
    '## Machine-Readable Protocols',
    '',
    `- \`GET ${baseUrl}/robots.txt\` — RFC 9309 + Content-Signal + AIPREF Content-Usage + Agentmap`,
    `- \`GET ${baseUrl}/sitemap.xml\` — XML sitemap index linking to pages, posts, collections, and products sub-sitemaps`,
    `- \`GET ${baseUrl}/.well-known/api-catalog\` — RFC 9727 API catalog (application/linkset+json)`,
    `- \`GET ${baseUrl}/.well-known/ai-catalog.json\` — ARD v0.9 manifest (application/ai-catalog+json)`,
    `- \`GET ${baseUrl}/.well-known/agent-skills/index.json\` — Agent Skills Discovery v0.2.0`,
    `- \`GET ${baseUrl}/mcp/server-card\` — SEP-2127 MCP Server Card`,
    `- \`POST ${baseUrl}/mcp\` — Streamable HTTP MCP JSON-RPC 2.0 server (13 tools: catalog, stock, cart, checkout)`,
    `- \`GET ${baseUrl}/openapi.json\` — OpenAPI 3.1 + MPP payment discovery`,
    `- \`GET ${baseUrl}/.well-known/ucp\` (alias \`/.well-known/ucp.json\`) — Universal Commerce Protocol profile (REST + MCP)`,
    `- \`GET ${baseUrl}/.well-known/acp.json\` — Agentic Commerce Protocol discovery`,
    `- \`GET ${baseUrl}/api/acp\` — Live ACP/UCP endpoint index`,
    `- \`POST ${baseUrl}/api/acp/carts\` — Create guest cart (\`{ "items": [{ "slug": "...", "quantity": 1 }] }\`)`,
    `- \`POST ${baseUrl}/api/acp/checkout_sessions\` (UCP alias \`/api/acp/checkout-sessions\`) — Create checkout session with totals, shipping options, and \`continue_url\``,
    `- \`GET / POST / PATCH ${baseUrl}/api/acp/checkout_sessions/{id}\` — Inspect or update buyer & shipping address`,
    `- \`POST ${baseUrl}/api/acp/checkout_sessions/{id}/complete\` — Complete order or receive 3DS/payment handoff \`continue_url\``,
    `- \`POST ${baseUrl}/api/acp/checkout_sessions/{id}/cancel\` — Cancel checkout session`,
    `- \`GET ${baseUrl}/api/acp/orders/{id}\` — Look up order status`,
    `- \`GET ${baseUrl}/api/health\` — Health status JSON`,
    '',
  ]

  try {
    const [collections, products] = await Promise.all([
      listAgentCollections(50),
      client.getProducts({ page: 1, limit: 50 }, { isActive: true }),
    ])

    if (collections.length > 0) {
      lines.push('## Collections', '')
      for (const col of collections) {
        lines.push(`- **${col.name}** (${baseUrl}/collections/${col.slug}): ${col.description || 'Product collection'}`)
      }
      lines.push('')
    }

    const visibleProducts = products.filter((p) => !p.tags?.includes(HIDDEN_PRODUCT_TAG))
    if (visibleProducts.length > 0) {
      lines.push('## Featured Catalog Products', '')
      for (const p of visibleProducts) {
        const price = formatMoney(p.basePrice, { locale: storeConfig.defaultLocale })
        lines.push(
          `- **${p.name}** — ${price} (SKU: ${p.sku}) — ${baseUrl}/product/${p.slug}`,
        )
      }
      lines.push('')
    }
  } catch {
    lines.push('## Catalog', '', 'Live catalog data is currently unreachable; check back shortly.', '')
  }

  try {
    const payload = await getPayload({ config })
    const posts = await payload.find({
      collection: 'posts',
      draft: false,
      overrideAccess: false,
      limit: 25,
      where: { _status: { equals: 'published' } },
      select: { title: true, slug: true, meta: { description: true } },
    })
    if (posts.docs.length > 0) {
      lines.push('## Blog Posts', '')
      for (const post of posts.docs) {
        if (!post.slug) continue
        lines.push(`- **${post.title}** (${baseUrl}/blog/${post.slug})${post.meta?.description ? `: ${post.meta.description}` : ''}`)
      }
      lines.push('')
    }
  } catch {
    // Gracefully skip CMS posts if DB unavailable
  }

  return new Response(lines.join('\n'), {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  })
}

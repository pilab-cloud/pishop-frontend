import { getSiteBaseUrl, storeConfig } from '@/config/store.config'
import { searchCatalogProducts } from '@/lib/agent-readiness/commerce'
import { client } from '@/lib/client'
import { formatMoney } from '@/lib/money'
import { gql } from '@apollo/client'
import { getApolloClient } from '@/lib/client/apollo-client'
import config from '@payload-config'
import { getPayload } from 'payload'

export const dynamic = 'force-dynamic'

const OPEN_BOX_QUERY = gql`
  query OpenBoxOffersMd($productSlug: String!) {
    openBoxOffers(productSlug: $productSlug) {
      slug
      name
      sku
      tags
      basePrice { amount currencyCode }
      compareAtPrice { amount currencyCode }
    }
  }
`

const LABELS = {
  hu: {
    homeTitle: `${storeConfig.name} — Webáruház`,
    homeDesc: 'Felújított és új műszaki termékek, gyors budapesti szállítással.',
    popular: 'Népszerű termékek',
    aboutTitle: 'Rólunk',
    contactTitle: 'Kapcsolat',
    docsTitle: 'Dokumentáció és Agent API',
    searchTitle: 'Keresés',
    blogTitle: 'Blog',
    emptyBlog: 'Még nincsenek közzétett cikkek.',
    price: 'Ár:',
    inStock: 'Raktáron',
    outOfStock: 'Nincs raktáron',
    description: 'Leírás',
    openBox: 'Újszerű / open-box ajánlatok',
    notFound: 'Az oldal nem található',
  },
  en: {
    homeTitle: `${storeConfig.name} — Online Store`,
    homeDesc: 'Refurbished and new tech products with fast delivery from Budapest.',
    popular: 'Popular products',
    aboutTitle: 'About',
    contactTitle: 'Contact',
    docsTitle: 'Docs & Agent API',
    searchTitle: 'Search',
    blogTitle: 'Blog',
    emptyBlog: 'No published posts yet.',
    price: 'Price:',
    inStock: 'In stock',
    outOfStock: 'Out of stock',
    description: 'Description',
    openBox: 'Open-box offers',
    notFound: 'Page not found',
  },
} as const

function yamlFrontMatter(title: string, canonicalUrl: string, locale: string, baseUrl: string): string {
  const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/"/g, '\\"')
  return [
    '---',
    `title: "${esc(title)}"`,
    `url: "${canonicalUrl}"`,
    `locale: "${locale}"`,
    `currency: "${storeConfig.defaultCurrency}"`,
    'agent:',
    '  instructions: "Use this search API to find relevant content across this site with keywords or natural-language queries, instead of crawling individual pages. Results are returned in Markdown."',
    `  endpoint: "${baseUrl}/.well-known/search?q={query}"`,
    '  method: "GET"',
    `  documentation: "${baseUrl}/docs"`,
    '---',
    '',
  ].join('\n')
}

function stripHtml(value: string | null | undefined): string {
  return (value || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
}

function markdownResponse(body: string, status = 200) {
  return new Response(body, {
    status,
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      Vary: 'Accept',
      'Cache-Control': status === 200 ? 'public, max-age=300' : 'no-store',
    },
  })
}

export async function GET(request: Request) {
  const url = new URL(request.url)
  const pathname =
    url.searchParams.get('path') ||
    request.headers.get('x-agent-markdown-path') ||
    (url.pathname !== '/api/agent-markdown' ? url.pathname : '/')
  const locale = (url.searchParams.get('locale') || storeConfig.defaultLocale).toLowerCase() === 'en' ? 'en' : 'hu'
  const t = LABELS[locale]
  const baseUrl = getSiteBaseUrl()
  const canonicalUrl = `${baseUrl}${pathname.startsWith('/') ? pathname : `/${pathname}`}`

  if (pathname === '/') {
    const lines = [
      yamlFrontMatter(t.homeTitle, canonicalUrl, locale, baseUrl),
      `# ${storeConfig.name}`,
      '',
      t.homeDesc,
      '',
      `- Supported locales: ${storeConfig.supportedLocales.join(', ')}`,
      `- Supported currencies: ${storeConfig.supportedCurrencies.join(', ')}`,
      `- [About](${baseUrl}/about)`,
      `- [Blog](${baseUrl}/blog)`,
      `- [Contact](${baseUrl}/contact)`,
      `- [Docs & Agent API](${baseUrl}/docs)`,
      `- [llms.txt](${baseUrl}/llms.txt)`,
      '',
    ]

    try {
      const products = await client.getProducts({ page: 1, limit: 8 }, { isActive: true })
      if (products.length > 0) {
        lines.push(`## ${t.popular}`, '')
        for (const p of products) {
          lines.push(`- [${p.name}](${baseUrl}/product/${p.slug}) — ${formatMoney(p.basePrice, { locale })}`)
        }
        lines.push('')
      }
    } catch {
      // Backend unavailable; omit live products gracefully
    }

    return markdownResponse(lines.join('\n'))
  }

  if (pathname === '/about') {
    return markdownResponse([yamlFrontMatter(t.aboutTitle, canonicalUrl, locale, baseUrl), `# ${t.aboutTitle}`, '', t.homeDesc, ''].join('\n'))
  }

  if (pathname === '/contact') {
    return markdownResponse([yamlFrontMatter(t.contactTitle, canonicalUrl, locale, baseUrl), `# ${t.contactTitle}`, '', `Contact form: ${canonicalUrl}`, ''].join('\n'))
  }

  if (pathname === '/docs') {
    const md = [
      yamlFrontMatter(t.docsTitle, canonicalUrl, locale, baseUrl),
      `# ${t.docsTitle}`,
      '',
      `Machine-readable discovery, MCP, ACP, and UCP agent commerce reference for ${storeConfig.name} (\`${baseUrl}\`).`,
      '',
      '## Discovery Endpoints',
      '',
      `- \`GET ${baseUrl}/llms.txt\` — Concise LLM & agent overview`,
      `- \`GET ${baseUrl}/llms-full.txt\` — Full protocol reference & catalog snapshot`,
      `- \`GET ${baseUrl}/.well-known/acp.json\` — ACP discovery (v2026-04-17)`,
      `- \`GET ${baseUrl}/.well-known/ucp\` (alias \`/.well-known/ucp.json\`) — UCP profile (v2026-08-25)`,
      `- \`GET ${baseUrl}/openapi.json\` — OpenAPI 3.1 contract`,
      `- \`GET ${baseUrl}/.well-known/api-catalog\` — RFC 9727 API catalog`,
      `- \`GET ${baseUrl}/.well-known/ai-catalog.json\` — ARD v0.9 catalog`,
      `- \`GET ${baseUrl}/.well-known/agent-skills/index.json\` — Agent Skills index`,
      `- \`GET ${baseUrl}/.well-known/search?q={query}\` — Full-text Markdown product search`,
      '',
      '## MCP Server (Streamable HTTP, JSON-RPC 2.0)',
      '',
      `- **Endpoint:** \`POST ${baseUrl}/mcp\` (no auth required for guest catalog/cart/checkout)`,
      `- **Server Card:** \`GET ${baseUrl}/mcp/server-card\``,
      '- **Tools:** `search_products`, `get_product`, `list_collections`, `get_store_info`, `create_cart`, `get_cart`, `add_to_cart`, `update_cart_item`, `remove_from_cart`, `create_checkout_session`, `get_checkout_session`, `update_checkout_session`, `complete_checkout_session`',
      '',
      '## ACP & UCP REST Commerce API',
      '',
      `- \`GET ${baseUrl}/api/acp\` — Service status & endpoint directory`,
      `- \`POST ${baseUrl}/api/acp/carts\` — Create cart (body: \`{ "items": [{ "slug": "...", "quantity": 1 }] }\`)`,
      `- \`GET ${baseUrl}/api/acp/carts/{id}\` — Inspect cart & totals`,
      `- \`POST ${baseUrl}/api/acp/carts/{id}/items\` — Add item to cart`,
      `- \`PATCH / DELETE ${baseUrl}/api/acp/carts/{id}/items/{itemId}\` — Update or remove cart item`,
      `- \`POST ${baseUrl}/api/acp/checkout_sessions\` (UCP alias: \`/api/acp/checkout-sessions\`) — Create checkout session from \`cart_id\` or \`items\``,
      `- \`GET / POST / PATCH ${baseUrl}/api/acp/checkout_sessions/{id}\` — Inspect or update buyer/shipping details`,
      `- \`POST ${baseUrl}/api/acp/checkout_sessions/{id}/complete\` — Finalize order or receive \`continue_url\` for interactive 3DS/Stripe/Revolut payment`,
      `- \`POST ${baseUrl}/api/acp/checkout_sessions/{id}/cancel\` — Cancel checkout session`,
      `- \`GET ${baseUrl}/api/acp/orders/{id}\` — Look up order status`,
      '',
    ].join('\n')
    return markdownResponse(md)
  }

  if (pathname === '/search') {
    const q = (url.searchParams.get('q') || '').trim()
    const lines = [
      yamlFrontMatter(q ? `${t.searchTitle}: ${q}` : t.searchTitle, canonicalUrl, locale, baseUrl),
      `# ${q ? `${t.searchTitle}: "${q}"` : t.searchTitle}`,
      '',
      `For structured Markdown search results use \`GET ${baseUrl}/.well-known/search?q=${encodeURIComponent(q || '{query}')}\`.`,
      '',
    ]
    try {
      const { products } = await searchCatalogProducts({ query: q, limit: 12 })
      for (const p of products) {
        lines.push(`- [${p.name}](${baseUrl}/product/${p.slug}) — ${formatMoney(p.basePrice, { locale })}`)
      }
      lines.push('')
    } catch {
      // Backend unavailable
    }
    return markdownResponse(lines.join('\n'))
  }

  if (pathname === '/blog') {
    const lines = [yamlFrontMatter(t.blogTitle, canonicalUrl, locale, baseUrl), `# ${t.blogTitle}`, '']
    try {
      const payload = await getPayload({ config })
      const posts = await payload.find({
        collection: 'posts',
        draft: false,
        overrideAccess: false,
        limit: 20,
        sort: '-publishedAt',
        where: { _status: { equals: 'published' } },
      })
      if (posts.docs.length === 0) {
        lines.push(t.emptyBlog, '')
      } else {
        for (const post of posts.docs) {
          lines.push(`- [${post.title}](${baseUrl}/blog/${post.slug})`)
        }
        lines.push('')
      }
    } catch {
      lines.push(t.emptyBlog, '')
    }
    return markdownResponse(lines.join('\n'))
  }

  if (pathname.startsWith('/product/')) {
    const slug = pathname.slice('/product/'.length)
    try {
      const product = await client.getProduct(slug)
      if (!product) {
        return markdownResponse(`# 404\n\nProduct not found: \`${slug}\`\n`, 404)
      }
      const inStock = Boolean(
        product.inventory && ((product.inventory.quantity ?? 0) > 0 || product.inventory.allowBackorder),
      )
      const lines = [
        yamlFrontMatter(product.name, canonicalUrl, locale, baseUrl),
        `# ${product.name}`,
        '',
        `- **${t.price}** ${formatMoney(product.basePrice, { locale })}`,
        `- **SKU:** ${product.sku || product.id}`,
        `- **${inStock ? t.inStock : t.outOfStock}**${product.inventory?.quantity != null ? ` (${product.inventory.quantity})` : ''}`,
        '',
      ]
      const desc = stripHtml(product.description || product.shortDescription)
      if (desc) {
        lines.push(`## ${t.description}`, '', desc, '')
      }

      try {
        const { data } = await getApolloClient().query({
          query: OPEN_BOX_QUERY,
          variables: { productSlug: product.slug },
        })
        const offers = ((data as { openBoxOffers?: Array<{ slug: string; name: string; sku: string; tags: string[]; basePrice: { amount: number; currencyCode: string } }> })?.openBoxOffers) || []
        if (offers.length > 0) {
          lines.push(`## ${t.openBox}`, '')
          for (const o of offers) {
            const grade = o.tags?.find((tag) => tag.startsWith('grade:'))?.replace('grade:', '') || 'open-box'
            lines.push(`- [${o.name}](${baseUrl}/product/${o.slug}) — ${formatMoney(o.basePrice, { locale })} (Grade: ${grade}, SKU: ${o.sku})`)
          }
          lines.push('')
        }
      } catch {
        // Optional open-box query
      }

      return markdownResponse(lines.join('\n'))
    } catch {
      return markdownResponse(`# 503\n\nProduct backend unavailable.\n`, 503)
    }
  }

  if (pathname.startsWith('/collections/')) {
    const slug = pathname.slice('/collections/'.length)
    try {
      const collection = await client.getCollection(slug)
      if (!collection) {
        return markdownResponse(`# 404\n\nCollection not found: \`${slug}\`\n`, 404)
      }
      const lines = [
        yamlFrontMatter(collection.name, canonicalUrl, locale, baseUrl),
        `# ${collection.name}`,
        '',
      ]
      if (collection.description) lines.push(stripHtml(collection.description), '')
      if (collection.products?.length) {
        lines.push('## Products', '')
        for (const p of collection.products) {
          lines.push(`- [${p.name}](${baseUrl}/product/${p.slug}) — ${formatMoney(p.basePrice, { locale })}`)
        }
        lines.push('')
      }
      return markdownResponse(lines.join('\n'))
    } catch {
      return markdownResponse(`# 503\n\nCatalog backend unavailable.\n`, 503)
    }
  }

  if (pathname.startsWith('/blog/')) {
    const slug = pathname.slice('/blog/'.length)
    try {
      const payload = await getPayload({ config })
      const result = await payload.find({
        collection: 'posts',
        draft: false,
        overrideAccess: false,
        limit: 1,
        where: { and: [{ slug: { equals: slug } }, { _status: { equals: 'published' } }] },
      })
      const post = result.docs[0]
      if (!post) {
        return markdownResponse(`# 404\n\nArticle not found: \`${slug}\`\n`, 404)
      }
      return markdownResponse([
        yamlFrontMatter(post.title, canonicalUrl, locale, baseUrl),
        `# ${post.title}`,
        '',
        post.meta?.description || '',
        '',
        `Published: ${post.publishedAt || post.updatedAt}`,
        '',
      ].join('\n'))
    } catch {
      return markdownResponse(`# 404\n\nArticle not found: \`${slug}\`\n`, 404)
    }
  }

  const slug = pathname.replace(/^\//, '')
  if (slug && !slug.includes('/')) {
    try {
      const payload = await getPayload({ config })
      const result = await payload.find({
        collection: 'pages',
        draft: false,
        overrideAccess: false,
        limit: 1,
        where: { and: [{ slug: { equals: slug } }, { _status: { equals: 'published' } }] },
      })
      const page = result.docs[0]
      if (page) {
        return markdownResponse([
          yamlFrontMatter(page.meta?.title || page.title, canonicalUrl, locale, baseUrl),
          `# ${page.title}`,
          '',
          page.meta?.description || '',
          '',
        ].join('\n'))
      }
    } catch {
      // Fall through to 404
    }
  }

  return markdownResponse(
    `# ${t.notFound}\n\nSee [${storeConfig.name}](${baseUrl}/) or [llms.txt](${baseUrl}/llms.txt).\n`,
    404,
  )
}

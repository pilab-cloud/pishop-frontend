import { getSiteBaseUrl, storeConfig } from '@/config/store.config'
import { client } from '@/lib/client'
import { formatMoney } from '@/lib/money'
import config from '@payload-config'
import { getPayload } from 'payload'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const url = new URL(request.url)
  const query = (url.searchParams.get('q') || '').trim()
  const baseUrl = getSiteBaseUrl()
  const sections: string[] = [
    `# Search results${query ? ` for "${query}"` : ''}`,
    '',
    `Store: ${storeConfig.name} (${baseUrl})`,
    '',
  ]

  const lowerQ = query.toLowerCase()
  let totalHits = 0

  try {
    const [products, collections] = await Promise.all([
      client.getProducts(
        { page: 1, limit: 15 },
        { ...(query ? { tags: [query] } : {}), isActive: true },
      ),
      client.getCollections({ page: 1, limit: 25 }),
    ])

    if (products.length > 0) {
      totalHits += products.length
      sections.push('## Products', '')
      for (const p of products) {
        const price = formatMoney(p.basePrice, { locale: storeConfig.defaultLocale })
        const desc = (p.shortDescription || p.description || '').replace(/<[^>]*>/g, '').slice(0, 140)
        sections.push(`- [${p.name}](${baseUrl}/product/${p.slug}) — **${price}** (SKU: ${p.sku})${desc ? `: ${desc}` : ''}`)
      }
      sections.push('')
    }

    const matchingCollections = query
      ? collections.filter(
          (c) =>
            c.name.toLowerCase().includes(lowerQ) ||
            (c.description || '').toLowerCase().includes(lowerQ) ||
            c.slug.toLowerCase().includes(lowerQ),
        )
      : collections.slice(0, 8)

    if (matchingCollections.length > 0) {
      totalHits += matchingCollections.length
      sections.push('## Collections', '')
      for (const c of matchingCollections) {
        sections.push(`- [${c.name}](${baseUrl}/collections/${c.slug})${c.description ? `: ${c.description}` : ''}`)
      }
      sections.push('')
    }
  } catch {
    sections.push('> Note: Live product catalog backend is temporarily unavailable.', '')
  }

  try {
    const payload = await getPayload({ config })
    const [pages, posts] = await Promise.all([
      payload.find({
        collection: 'pages',
        draft: false,
        overrideAccess: false,
        limit: 20,
        where: { _status: { equals: 'published' } },
        select: { title: true, slug: true, meta: { description: true } },
      }),
      payload.find({
        collection: 'posts',
        draft: false,
        overrideAccess: false,
        limit: 20,
        where: { _status: { equals: 'published' } },
        select: { title: true, slug: true, meta: { description: true } },
      }),
    ])

    const matchedPages = pages.docs.filter((doc) => {
      if (!doc.slug) return false
      if (!query) return true
      return (
        (doc.title || '').toLowerCase().includes(lowerQ) ||
        doc.slug.toLowerCase().includes(lowerQ) ||
        (doc.meta?.description || '').toLowerCase().includes(lowerQ)
      )
    })

    const matchedPosts = posts.docs.filter((doc) => {
      if (!doc.slug) return false
      if (!query) return true
      return (
        (doc.title || '').toLowerCase().includes(lowerQ) ||
        doc.slug.toLowerCase().includes(lowerQ) ||
        (doc.meta?.description || '').toLowerCase().includes(lowerQ)
      )
    })

    if (matchedPages.length > 0 || matchedPosts.length > 0) {
      sections.push('## Pages & Articles', '')
      for (const doc of matchedPages.slice(0, 10)) {
        totalHits++
        sections.push(`- [${doc.title || doc.slug}](${baseUrl}/${doc.slug})${doc.meta?.description ? `: ${doc.meta.description}` : ''}`)
      }
      for (const post of matchedPosts.slice(0, 10)) {
        totalHits++
        sections.push(`- [${post.title || post.slug}](${baseUrl}/blog/${post.slug})${post.meta?.description ? `: ${post.meta.description}` : ''}`)
      }
      sections.push('')
    }
  } catch {
    // Gracefully skip CMS results if DB unavailable
  }

  // Always include key storefront guides when query matches or produces few hits
  if (totalHits === 0) {
    sections.push(
      'No direct catalog matches were found. Useful starting points:',
      '',
      `- [${storeConfig.name} Home](${baseUrl}/)`,
      `- [About](${baseUrl}/about)`,
      `- [Contact](${baseUrl}/contact)`,
      `- [Documentation & Agent API](${baseUrl}/docs)`,
      `- [LLM Overview](${baseUrl}/llms.txt)`,
      '',
    )
  }

  return new Response(sections.join('\n'), {
    status: 200,
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Accept-Query': 'q',
      'Cache-Control': 'public, max-age=60',
      'Access-Control-Allow-Origin': '*',
    },
  })
}

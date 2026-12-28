import { getReverseDnsPrefix, getSiteBaseUrl, storeConfig } from '@/config/store.config'

export const dynamic = 'force-dynamic'

export async function GET() {
  const baseUrl = getSiteBaseUrl()
  const rawDescription = `Search catalog, check stock, manage carts, and create checkout sessions for ${storeConfig.name}.`
  const description = rawDescription.length > 100 ? rawDescription.slice(0, 97) + '...' : rawDescription

  const card = {
    $schema: 'https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json',
    name: `${getReverseDnsPrefix()}/storefront`,
    version: '1.0.0',
    title: `${storeConfig.name} Storefront MCP`,
    description,
    websiteUrl: baseUrl,
    icons: [
      {
        src: `${baseUrl}/android-chrome-192x192.png`,
        mimeType: 'image/png',
        sizes: ['192x192'],
      },
    ],
    remotes: [
      {
        type: 'streamable-http',
        url: `${baseUrl}/mcp`,
      },
    ],
  }

  return new Response(JSON.stringify(card, null, 2), {
    status: 200,
    headers: {
      'Content-Type': 'application/mcp-server-card+json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'public, max-age=3600',
    },
  })
}

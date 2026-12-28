import { getSiteBaseUrl } from '@/config/store.config'

export const dynamic = 'force-dynamic'

export async function GET() {
  const baseUrl = getSiteBaseUrl()

  const linkset = {
    linkset: [
      {
        anchor: `${baseUrl}/api`,
        'service-desc': [
          {
            href: `${baseUrl}/openapi.json`,
            type: 'application/openapi+json',
          },
        ],
        'service-doc': [
          {
            href: `${baseUrl}/docs`,
            type: 'text/html',
          },
        ],
        status: [
          {
            href: `${baseUrl}/api/health`,
            type: 'application/json',
          },
        ],
      },
      {
        anchor: `${baseUrl}/mcp`,
        'service-desc': [
          {
            href: `${baseUrl}/mcp/server-card`,
            type: 'application/mcp-server-card+json',
          },
        ],
        'service-doc': [
          {
            href: `${baseUrl}/llms-full.txt`,
            type: 'text/plain',
          },
        ],
        status: [
          {
            href: `${baseUrl}/api/health`,
            type: 'application/json',
          },
        ],
      },
      {
        anchor: `${baseUrl}/api/acp`,
        'service-desc': [
          {
            href: `${baseUrl}/.well-known/acp.json`,
            type: 'application/json',
          },
          {
            href: `${baseUrl}/.well-known/ucp`,
            type: 'application/json',
          },
        ],
        'service-doc': [
          {
            href: `${baseUrl}/openapi.json`,
            type: 'application/openapi+json',
          },
        ],
        status: [
          {
            href: `${baseUrl}/api/acp`,
            type: 'application/json',
          },
        ],
      },
    ],
  }

  return new Response(JSON.stringify(linkset, null, 2), {
    status: 200,
    headers: {
      'Content-Type': 'application/linkset+json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'public, max-age=3600',
    },
  })
}

import { getSiteBaseUrl } from '@/config/store.config'

export const dynamic = 'force-dynamic'

export async function GET() {
  const baseUrl = getSiteBaseUrl()

  const profile = {
    ucp: {
      version: '2026-08-25',
      services: {
        'dev.ucp.shopping': [
          {
            version: '2026-08-25',
            spec: 'https://ucp.dev/2026-08-25/specification/overview/',
            transport: 'rest',
            schema: 'https://ucp.dev/2026-08-25/services/shopping/rest.openapi.json',
            endpoint: `${baseUrl}/api/acp`,
          },
        ],
      },
      capabilities: {
        'dev.ucp.shopping.checkout': [
          {
            version: '2026-08-25',
            spec: 'https://ucp.dev/2026-08-25/specification/shopping/checkout/',
            schema: 'https://ucp.dev/2026-08-25/schemas/shopping/checkout.json',
          },
        ],
      },
      payment_handlers: {},
    },
  }

  return new Response(JSON.stringify(profile, null, 2), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'public, max-age=3600',
    },
  })
}

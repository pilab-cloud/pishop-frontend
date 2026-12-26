import { bcp47Locale, getSiteBaseUrl, storeConfig } from '@/config/store.config'

export const dynamic = 'force-dynamic'

export async function GET() {
  const baseUrl = getSiteBaseUrl()

  const acp = {
    protocol: {
      name: 'acp',
      version: '2026-04-17',
      supported_versions: ['2026-04-17'],
      documentation_url: `${baseUrl}/docs`,
    },
    api_base_url: `${baseUrl}/api/acp`,
    transports: ['rest', 'mcp'],
    capabilities: {
      services: ['checkout', 'orders', 'carts'],
      supported_currencies: storeConfig.supportedCurrencies,
      supported_locales: storeConfig.supportedLocales.map((l) => bcp47Locale(l)),
    },
  }

  return new Response(JSON.stringify(acp, null, 2), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'public, max-age=3600',
    },
  })
}

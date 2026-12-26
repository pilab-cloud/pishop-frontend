import { getSiteBaseUrl, storeConfig } from '@/config/store.config'

export const dynamic = 'force-dynamic'

export async function GET() {
  const baseUrl = getSiteBaseUrl()
  return Response.json(
    {
      protocol: 'acp',
      version: '2026-04-17',
      service: storeConfig.name,
      discovery: `${baseUrl}/.well-known/acp.json`,
      mcp: `${baseUrl}/mcp`,
      openapi: `${baseUrl}/openapi.json`,
      status: 'ok',
    },
    {
      status: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'public, max-age=3600',
      },
    },
  )
}

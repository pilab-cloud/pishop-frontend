import { getSiteBaseUrl } from '@/config/store.config'
import {
  AGENT_CORS_HEADERS,
  buildAcpDiscoveryDocument,
} from '@/lib/agent-readiness/commerce'

export const dynamic = 'force-dynamic'

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: AGENT_CORS_HEADERS })
}

export async function GET() {
  const baseUrl = getSiteBaseUrl()
  const acp = buildAcpDiscoveryDocument(baseUrl)

  return new Response(JSON.stringify(acp, null, 2), {
    status: 200,
    headers: {
      ...AGENT_CORS_HEADERS,
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  })
}

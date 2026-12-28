import { getSiteBaseUrl, storeConfig } from '@/config/store.config'
import {
  ACP_PROTOCOL_VERSION,
  AGENT_CORS_HEADERS,
  UCP_PROTOCOL_VERSION,
} from '@/lib/agent-readiness/commerce'

export const dynamic = 'force-dynamic'

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: AGENT_CORS_HEADERS })
}

export async function GET() {
  const baseUrl = getSiteBaseUrl()
  const apiBase = `${baseUrl}/api/acp`
  return Response.json(
    {
      protocol: 'acp',
      version: ACP_PROTOCOL_VERSION,
      ucp_version: UCP_PROTOCOL_VERSION,
      service: storeConfig.name,
      discovery: `${baseUrl}/.well-known/acp.json`,
      ucp_profile: `${baseUrl}/.well-known/ucp`,
      mcp: `${baseUrl}/mcp`,
      openapi: `${baseUrl}/openapi.json`,
      endpoints: {
        carts: `${apiBase}/carts`,
        cart: `${apiBase}/carts/{id}`,
        cart_items: `${apiBase}/carts/{id}/items`,
        checkout_sessions: `${apiBase}/checkout_sessions`,
        ucp_checkout_sessions: `${apiBase}/checkout-sessions`,
        orders: `${apiBase}/orders/{id}`,
      },
      status: 'ok',
    },
    {
      status: 200,
      headers: {
        ...AGENT_CORS_HEADERS,
        'Cache-Control': 'public, max-age=3600',
      },
    },
  )
}

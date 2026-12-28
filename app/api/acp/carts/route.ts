import {
  AGENT_CORS_HEADERS,
  createAgentCart,
  formatAgentCart,
  type AgentLineItemInput,
} from '@/lib/agent-readiness/commerce'

export const dynamic = 'force-dynamic'

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: AGENT_CORS_HEADERS })
}

export async function POST(request: Request) {
  let body: { items?: AgentLineItemInput[] } = {}
  try {
    const text = await request.text()
    if (text.trim()) {
      body = JSON.parse(text)
    }
  } catch {
    return Response.json(
      { error: { code: 'invalid_json', message: 'Request body must be valid JSON' } },
      { status: 400, headers: AGENT_CORS_HEADERS },
    )
  }

  try {
    const cart = await createAgentCart(Array.isArray(body.items) ? body.items : undefined)
    return Response.json(formatAgentCart(cart), {
      status: 201,
      headers: AGENT_CORS_HEADERS,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to create cart'
    const status = /not found|must provide/i.test(message) ? 400 : 502
    return Response.json(
      { error: { code: 'cart_create_failed', message } },
      { status, headers: AGENT_CORS_HEADERS },
    )
  }
}

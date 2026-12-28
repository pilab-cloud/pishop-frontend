import {
  addAgentCartItem,
  AGENT_CORS_HEADERS,
  formatAgentCart,
  type AgentLineItemInput,
} from '@/lib/agent-readiness/commerce'

export const dynamic = 'force-dynamic'

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: AGENT_CORS_HEADERS })
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params
  let body: AgentLineItemInput
  try {
    body = await request.json()
  } catch {
    return Response.json(
      { error: { code: 'invalid_json', message: 'Request body must be valid JSON' } },
      { status: 400, headers: AGENT_CORS_HEADERS },
    )
  }

  try {
    const cart = await addAgentCartItem(id, body)
    return Response.json(formatAgentCart(cart), {
      status: 200,
      headers: AGENT_CORS_HEADERS,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to add item to cart'
    const status = /not found|must provide/i.test(message) ? 400 : 502
    return Response.json(
      { error: { code: 'cart_add_failed', message } },
      { status, headers: AGENT_CORS_HEADERS },
    )
  }
}

import {
  AGENT_CORS_HEADERS,
  formatAgentCart,
  getAgentCart,
} from '@/lib/agent-readiness/commerce'

export const dynamic = 'force-dynamic'

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: AGENT_CORS_HEADERS })
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params
  try {
    const cart = await getAgentCart(id)
    if (!cart) {
      return Response.json(
        { error: { code: 'cart_not_found', message: `Cart not found: ${id}` } },
        { status: 404, headers: AGENT_CORS_HEADERS },
      )
    }
    return Response.json(formatAgentCart(cart), {
      status: 200,
      headers: AGENT_CORS_HEADERS,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to fetch cart'
    return Response.json(
      { error: { code: 'cart_fetch_failed', message } },
      { status: 502, headers: AGENT_CORS_HEADERS },
    )
  }
}

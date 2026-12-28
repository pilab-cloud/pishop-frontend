import {
  AGENT_CORS_HEADERS,
  formatAgentCart,
  removeAgentCartItem,
  updateAgentCartItem,
} from '@/lib/agent-readiness/commerce'

export const dynamic = 'force-dynamic'

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: AGENT_CORS_HEADERS })
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string; itemId: string }> },
) {
  const { id, itemId } = await context.params
  let body: { quantity?: number }
  try {
    body = await request.json()
  } catch {
    return Response.json(
      { error: { code: 'invalid_json', message: 'Request body must be valid JSON' } },
      { status: 400, headers: AGENT_CORS_HEADERS },
    )
  }

  if (typeof body.quantity !== 'number' || !Number.isFinite(body.quantity)) {
    return Response.json(
      { error: { code: 'invalid_quantity', message: 'Field "quantity" must be a number' } },
      { status: 400, headers: AGENT_CORS_HEADERS },
    )
  }

  try {
    const cart = await updateAgentCartItem(id, itemId, body.quantity)
    return Response.json(formatAgentCart(cart), {
      status: 200,
      headers: AGENT_CORS_HEADERS,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to update cart item'
    return Response.json(
      { error: { code: 'cart_update_failed', message } },
      { status: 502, headers: AGENT_CORS_HEADERS },
    )
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string; itemId: string }> },
) {
  const { id, itemId } = await context.params
  try {
    const cart = await removeAgentCartItem(id, itemId)
    return Response.json(formatAgentCart(cart), {
      status: 200,
      headers: AGENT_CORS_HEADERS,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to remove cart item'
    return Response.json(
      { error: { code: 'cart_remove_failed', message } },
      { status: 502, headers: AGENT_CORS_HEADERS },
    )
  }
}

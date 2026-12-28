import {
  AGENT_CORS_HEADERS,
  formatAgentCheckoutSession,
  getAgentCheckoutSession,
  updateAgentCheckoutSession,
  type CreateAgentCheckoutInput,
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
  const session = await getAgentCheckoutSession(id)
  if (!session) {
    return Response.json(
      { error: { code: 'checkout_not_found', message: `Checkout session not found: ${id}` } },
      { status: 404, headers: AGENT_CORS_HEADERS },
    )
  }
  return Response.json(formatAgentCheckoutSession(session), {
    status: 200,
    headers: AGENT_CORS_HEADERS,
  })
}

async function handleUpdate(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params
  let body: Partial<CreateAgentCheckoutInput>
  try {
    body = await request.json()
  } catch {
    return Response.json(
      { error: { code: 'invalid_json', message: 'Request body must be valid JSON' } },
      { status: 400, headers: AGENT_CORS_HEADERS },
    )
  }

  try {
    const updated = await updateAgentCheckoutSession(id, body)
    return Response.json(formatAgentCheckoutSession(updated), {
      status: 200,
      headers: AGENT_CORS_HEADERS,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to update checkout session'
    const status = /not found/i.test(message) ? 404 : 400
    return Response.json(
      { error: { code: 'checkout_update_failed', message } },
      { status, headers: AGENT_CORS_HEADERS },
    )
  }
}

export const POST = handleUpdate
export const PATCH = handleUpdate
export const PUT = handleUpdate

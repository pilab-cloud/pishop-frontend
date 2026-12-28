import {
  AGENT_CORS_HEADERS,
  createAgentCheckoutSession,
  fetchAvailableFulfillmentOptions,
  formatAgentCheckoutSession,
  type CreateAgentCheckoutInput,
} from '@/lib/agent-readiness/commerce'

export const dynamic = 'force-dynamic'

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: AGENT_CORS_HEADERS })
}

export async function POST(request: Request) {
  let body: CreateAgentCheckoutInput
  try {
    body = await request.json()
  } catch {
    return Response.json(
      { error: { code: 'invalid_json', message: 'Request body must be valid JSON' } },
      { status: 400, headers: AGENT_CORS_HEADERS },
    )
  }

  try {
    const [session, fulfillmentOptions] = await Promise.all([
      createAgentCheckoutSession(body),
      fetchAvailableFulfillmentOptions(),
    ])
    return Response.json(
      formatAgentCheckoutSession(session, undefined, undefined, fulfillmentOptions),
      {
        status: 201,
        headers: AGENT_CORS_HEADERS,
      },
    )
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to create checkout session'
    const status = /insufficient stock|out of stock/i.test(message)
      ? 409
      : /not found|provide either|must provide/i.test(message)
        ? 400
        : 502
    return Response.json(
      { error: { code: 'checkout_create_failed', message } },
      { status, headers: AGENT_CORS_HEADERS },
    )
  }
}

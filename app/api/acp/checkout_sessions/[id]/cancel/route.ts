import {
  AGENT_CORS_HEADERS,
  formatAgentCheckoutSession,
  getAgentCheckoutSession,
} from '@/lib/agent-readiness/commerce'

export const dynamic = 'force-dynamic'

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: AGENT_CORS_HEADERS })
}

export async function POST(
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
  return Response.json(formatAgentCheckoutSession(session, undefined, 'canceled'), {
    status: 200,
    headers: AGENT_CORS_HEADERS,
  })
}

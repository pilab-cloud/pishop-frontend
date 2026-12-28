import {
  AGENT_CORS_HEADERS,
  completeAgentCheckoutSession,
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
  try {
    const result = await completeAgentCheckoutSession(id)
    return Response.json(
      {
        ...result.session,
        ...(result.order ? { order: result.order } : {}),
        requires_escalation: result.requires_escalation,
      },
      {
        status: 200,
        headers: AGENT_CORS_HEADERS,
      },
    )
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to complete checkout session'
    const status = /not found/i.test(message) ? 404 : 400
    return Response.json(
      { error: { code: 'checkout_complete_failed', message } },
      { status, headers: AGENT_CORS_HEADERS },
    )
  }
}

/**
 * Lightweight liveness/readiness endpoint.
 *
 * The Kubernetes readiness probe used to hit `/`, which triggers a full
 * dynamic render (Payload query + several GraphQL calls) every 10 seconds.
 */
export const dynamic = 'force-dynamic'

export function GET() {
  return Response.json({ status: 'ok' })
}

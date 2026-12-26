import { buildAiCatalogDocument } from '@/lib/agent-readiness/ai-catalog'

export const dynamic = 'force-dynamic'

export async function GET() {
  return new Response(JSON.stringify(buildAiCatalogDocument(), null, 2), {
    status: 200,
    headers: {
      'Content-Type': 'application/ai-catalog+json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'public, max-age=3600',
    },
  })
}

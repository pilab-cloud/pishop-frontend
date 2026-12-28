import type { NextRequest } from 'next/server'

import { buildUrlSetXml, createXmlResponse, parseProductShardParam } from '@/lib/sitemap'
import { loadProductShardCount, loadProductsSitemap } from '@/lib/sitemap-data'

export const dynamic = 'force-dynamic'

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ chunk: string }> },
) {
  const { chunk } = await context.params
  const shard = parseProductShardParam(chunk)
  if (shard === null) {
    return new Response('Not Found', { status: 404 })
  }

  const { count } = await loadProductShardCount()
  if (shard > count) {
    return new Response('Not Found', { status: 404 })
  }

  const { entries, cacheable } = await loadProductsSitemap(shard)
  return createXmlResponse(buildUrlSetXml(entries), { cacheable })
}

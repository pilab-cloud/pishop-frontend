import { buildSitemapIndexXml, createXmlResponse } from '@/lib/sitemap'
import { loadSitemapIndex } from '@/lib/sitemap-data'

export const dynamic = 'force-dynamic'

export async function GET() {
  const { entries, cacheable } = await loadSitemapIndex()
  return createXmlResponse(buildSitemapIndexXml(entries), { cacheable })
}

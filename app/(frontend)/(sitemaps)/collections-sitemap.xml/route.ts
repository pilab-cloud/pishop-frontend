import { buildUrlSetXml, createXmlResponse } from '@/lib/sitemap'
import { loadCollectionsSitemap } from '@/lib/sitemap-data'

export const dynamic = 'force-dynamic'

export async function GET() {
  const { entries, cacheable } = await loadCollectionsSitemap()
  return createXmlResponse(buildUrlSetXml(entries), { cacheable })
}

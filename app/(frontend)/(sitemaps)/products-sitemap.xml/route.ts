import { buildUrlSetXml, createXmlResponse } from '@/lib/sitemap'
import { loadProductsSitemap } from '@/lib/sitemap-data'

export const dynamic = 'force-dynamic'

export async function GET() {
  const { entries, cacheable } = await loadProductsSitemap(1)
  return createXmlResponse(buildUrlSetXml(entries), { cacheable })
}

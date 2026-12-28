import { buildUrlSetXml, createXmlResponse } from '@/lib/sitemap'
import { loadPagesSitemap } from '@/lib/sitemap-data'

export const dynamic = 'force-dynamic'

export async function GET() {
  const { entries, cacheable } = await loadPagesSitemap()
  return createXmlResponse(buildUrlSetXml(entries), { cacheable })
}

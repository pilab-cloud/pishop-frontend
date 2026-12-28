import { buildUrlSetXml, createXmlResponse } from '@/lib/sitemap'
import { loadPostsSitemap } from '@/lib/sitemap-data'

export const dynamic = 'force-dynamic'

export async function GET() {
  const { entries, cacheable } = await loadPostsSitemap()
  return createXmlResponse(buildUrlSetXml(entries), { cacheable })
}

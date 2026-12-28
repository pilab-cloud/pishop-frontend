import { buildBingSiteAuthXml, resolveBingSiteVerification } from '@/lib/bing-config'

export const dynamic = 'force-dynamic'

/**
 * Serves `/BingSiteAuth.xml` dynamically from `BING_SITE_VERIFICATION`
 * (falling back to the store's default Bing Webmaster Tools token, or 404
 * when explicitly disabled via `BING_SITE_VERIFICATION=none`).
 */
export async function GET() {
  const token = resolveBingSiteVerification()
  if (!token) {
    return new Response('Not Found', {
      status: 404,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    })
  }

  return new Response(buildBingSiteAuthXml(token), {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600',
    },
  })
}

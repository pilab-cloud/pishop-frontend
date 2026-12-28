import { validateIndexNowKey } from '@/lib/indexnow'

export const dynamic = 'force-dynamic'

/**
 * Serves the IndexNow ownership verification key as plain text.
 * `proxy.ts` rewrites `GET /<INDEXNOW_KEY>.txt` to this handler at runtime
 * so keys can be provisioned or rotated via K8s env vars without rebuilding.
 */
export async function GET() {
  const key = validateIndexNowKey(process.env.INDEXNOW_KEY)
  if (!key) {
    return new Response('Not Found', {
      status: 404,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    })
  }

  return new Response(key, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600',
    },
  })
}

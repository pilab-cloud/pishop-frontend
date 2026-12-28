import { revalidatePath, revalidateTag } from 'next/cache'
import { NextRequest, NextResponse } from 'next/server'
import { submitToIndexNow } from '@/lib/indexnow'
import {
  extractRevalidateSecret,
  parseRevalidatePayload,
  verifyRevalidateSecret,
} from '@/lib/revalidation'
import { SITEMAP_TAGS } from '@/lib/sitemap'

export const dynamic = 'force-dynamic'

/**
 * On-demand ISR + Data Cache revalidation endpoint for commerce entities
 * (products, categories, shelves) managed by `pi-shop-api`.
 *
 * Auth: `x-revalidate-secret: <REVALIDATE_SECRET>` or
 * `Authorization: Bearer <REVALIDATE_SECRET>`.
 */
export async function POST(request: NextRequest) {
  const expectedSecret = process.env.REVALIDATE_SECRET
  if (!expectedSecret) {
    return NextResponse.json(
      { error: 'Revalidation is not configured (REVALIDATE_SECRET missing)' },
      { status: 503 },
    )
  }

  const providedSecret = extractRevalidateSecret(request.headers)
  if (!verifyRevalidateSecret(providedSecret, expectedSecret)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const parsed = parseRevalidatePayload(body)
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 })
  }

  const { tags, paths, allProducts, skipIndexNow } = parsed.plan
  const effectiveTags = new Set(tags)

  if (allProducts || tags.some((tag) => tag === 'products' || tag.startsWith('product:'))) {
    effectiveTags.add(SITEMAP_TAGS.products)
    effectiveTags.add(SITEMAP_TAGS.index)
  }

  if (tags.includes('categories') || tags.includes('collections')) {
    effectiveTags.add(SITEMAP_TAGS.collections)
  }

  for (const tag of effectiveTags) {
    revalidateTag(tag, { expire: 0 })
  }

  for (const path of paths) {
    revalidatePath(path)
  }

  if (allProducts) {
    revalidatePath('/product/[slug]', 'page')
  }

  const indexNow =
    !skipIndexNow && paths.length > 0
      ? await submitToIndexNow(paths)
      : {
          ok: true,
          enabled: false,
          submittedCount: 0,
          totalUrls: 0,
          skippedReason: skipIndexNow
            ? 'Skipped by request (skipIndexNow=true)'
            : 'No specific paths provided',
          batches: [],
        }

  return NextResponse.json({
    revalidated: true,
    tags,
    paths,
    allProducts,
    indexNow: {
      ok: indexNow.ok,
      enabled: indexNow.enabled,
      submittedCount: indexNow.submittedCount,
      ...(indexNow.skippedReason ? { skippedReason: indexNow.skippedReason } : {}),
    },
    timestamp: new Date().toISOString(),
  })
}

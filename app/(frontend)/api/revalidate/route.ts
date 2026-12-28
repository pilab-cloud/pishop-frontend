import { revalidatePath, revalidateTag } from 'next/cache'
import { NextRequest, NextResponse } from 'next/server'
import {
  extractRevalidateSecret,
  parseRevalidatePayload,
  verifyRevalidateSecret,
} from '@/lib/revalidation'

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

  const { tags, paths, allProducts } = parsed.plan

  for (const tag of tags) {
    revalidateTag(tag, { expire: 0 })
  }

  for (const path of paths) {
    revalidatePath(path)
  }

  if (allProducts) {
    revalidatePath('/product/[slug]', 'page')
  }

  return NextResponse.json({
    revalidated: true,
    tags,
    paths,
    allProducts,
    timestamp: new Date().toISOString(),
  })
}

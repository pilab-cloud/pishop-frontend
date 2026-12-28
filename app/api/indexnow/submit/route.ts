import { NextRequest, NextResponse } from 'next/server'
import { submitToIndexNow } from '@/lib/indexnow'
import { extractRevalidateSecret, verifyRevalidateSecret } from '@/lib/revalidation'
import {
  loadCollectionsSitemap,
  loadPagesSitemap,
  loadPostsSitemap,
  loadProductShardCount,
  loadProductsSitemap,
} from '@/lib/sitemap-data'

export const dynamic = 'force-dynamic'

type IndexNowScope = 'all' | 'products' | 'collections' | 'pages' | 'posts'

const VALID_SCOPES = new Set<IndexNowScope>(['all', 'products', 'collections', 'pages', 'posts'])

async function collectScopeUrls(scope: IndexNowScope): Promise<string[]> {
  const urls: string[] = []

  if (scope === 'all' || scope === 'pages') {
    const pages = await loadPagesSitemap()
    urls.push(...pages.entries.map((entry) => entry.loc))
  }

  if (scope === 'all' || scope === 'posts') {
    const posts = await loadPostsSitemap()
    urls.push(...posts.entries.map((entry) => entry.loc))
  }

  if (scope === 'all' || scope === 'collections') {
    const collections = await loadCollectionsSitemap()
    urls.push(...collections.entries.map((entry) => entry.loc))
  }

  if (scope === 'all' || scope === 'products') {
    const { count } = await loadProductShardCount()
    for (let shard = 1; shard <= count; shard++) {
      const products = await loadProductsSitemap(shard)
      urls.push(...products.entries.map((entry) => entry.loc))
    }
  }

  return urls
}

/**
 * Authenticated manual / bulk IndexNow submission endpoint.
 *
 * Auth: `x-revalidate-secret: <REVALIDATE_SECRET>` or
 * `Authorization: Bearer <REVALIDATE_SECRET>`.
 *
 * Body:
 *   { "scope": "all" | "products" | "collections" | "pages" | "posts" }
 *   and/or
 *   { "paths": ["/product/foo"], "urls": ["https://shop.pilab.hu/blog/bar"] }
 */
export async function POST(request: NextRequest) {
  const expectedSecret = process.env.REVALIDATE_SECRET
  if (!expectedSecret) {
    return NextResponse.json(
      { error: 'IndexNow submission is not configured (REVALIDATE_SECRET missing)' },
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

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return NextResponse.json({ error: 'Request body must be a JSON object' }, { status: 400 })
  }

  const record = body as Record<string, unknown>
  const targets: string[] = []

  if (record.scope !== undefined && record.scope !== null) {
    if (typeof record.scope !== 'string' || !VALID_SCOPES.has(record.scope as IndexNowScope)) {
      return NextResponse.json(
        { error: 'Field "scope" must be one of: all, products, collections, pages, posts' },
        { status: 400 },
      )
    }
    const scopedUrls = await collectScopeUrls(record.scope as IndexNowScope)
    targets.push(...scopedUrls)
  }

  for (const field of ['paths', 'urls'] as const) {
    const val = record[field]
    if (val === undefined || val === null) continue
    if (!Array.isArray(val) || !val.every((item) => typeof item === 'string' && item.trim())) {
      return NextResponse.json(
        { error: `Field "${field}" must be an array of non-empty strings` },
        { status: 400 },
      )
    }
    targets.push(...(val as string[]))
  }

  if (targets.length === 0) {
    return NextResponse.json(
      { error: 'Provide "scope" or at least one entry in "paths" / "urls"' },
      { status: 400 },
    )
  }

  const result = await submitToIndexNow(targets)
  const status = !result.enabled || result.ok ? 200 : 502

  return NextResponse.json(
    {
      ...result,
      timestamp: new Date().toISOString(),
    },
    { status },
  )
}

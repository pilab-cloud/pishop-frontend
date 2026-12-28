import { createHash, timingSafeEqual } from 'node:crypto'

const SLUG_RE = /^[a-z0-9][a-z0-9-_]*$/i
const TAG_RE = /^[a-z0-9][a-z0-9:_-]*$/i

export type RevalidatePlan = {
  tags: string[]
  paths: string[]
  allProducts: boolean
  skipIndexNow: boolean
}

export type ParseRevalidateResult =
  | { ok: true; plan: RevalidatePlan }
  | { ok: false; error: string }

function sha256(value: string): Uint8Array {
  const digest = createHash('sha256').update(value, 'utf8').digest()
  return new Uint8Array(digest.buffer, digest.byteOffset, digest.byteLength)
}

/**
 * Constant-time secret check using SHA-256 digests so lengths are never leaked.
 */
export function verifyRevalidateSecret(
  provided: string | null | undefined,
  expected: string | null | undefined,
): boolean {
  const a = provided?.trim()
  const b = expected?.trim()
  if (!a || !b) return false
  return timingSafeEqual(sha256(a), sha256(b))
}

/**
 * Extracts a secret from `x-revalidate-secret` or `Authorization: Bearer <secret>`.
 */
export function extractRevalidateSecret(headers: Pick<Headers, 'get'>): string | null {
  const direct = headers.get('x-revalidate-secret')?.trim()
  if (direct) return direct

  const auth = headers.get('authorization')?.trim()
  if (!auth) return null
  const match = /^Bearer\s+(.+)$/i.exec(auth)
  return match?.[1]?.trim() || null
}

function normalizeStringArray(input: unknown, fieldName: string): string[] | { error: string } {
  if (input === undefined || input === null) return []
  if (!Array.isArray(input)) {
    return { error: `Field "${fieldName}" must be an array of strings` }
  }
  const out: string[] = []
  for (const item of input) {
    if (typeof item !== 'string' || !item.trim()) {
      return { error: `Field "${fieldName}" must contain non-empty strings` }
    }
    out.push(item.trim())
  }
  return out
}

export function parseRevalidatePayload(raw: unknown): ParseRevalidateResult {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: 'Request body must be a JSON object' }
  }

  const body = raw as Record<string, unknown>
  const tags = new Set<string>()
  const paths = new Set<string>()

  const singleSlug =
    typeof body.slug === 'string' && body.slug.trim() ? [body.slug.trim()] : []
  if (body.slug !== undefined && body.slug !== null && typeof body.slug !== 'string') {
    return { ok: false, error: 'Field "slug" must be a string' }
  }

  const multiSlugs = normalizeStringArray(body.slugs, 'slugs')
  if (!Array.isArray(multiSlugs)) return { ok: false, error: multiSlugs.error }

  for (const slug of [...singleSlug, ...multiSlugs]) {
    if (!SLUG_RE.test(slug)) {
      return { ok: false, error: `Invalid product slug: "${slug}"` }
    }
    tags.add(`product:${slug}`)
    paths.add(`/product/${slug}`)
  }

  const singleCategory =
    typeof body.categorySlug === 'string' && body.categorySlug.trim()
      ? [body.categorySlug.trim()]
      : []
  if (
    body.categorySlug !== undefined &&
    body.categorySlug !== null &&
    typeof body.categorySlug !== 'string'
  ) {
    return { ok: false, error: 'Field "categorySlug" must be a string' }
  }

  const multiCategories = normalizeStringArray(body.categorySlugs, 'categorySlugs')
  if (!Array.isArray(multiCategories)) return { ok: false, error: multiCategories.error }

  for (const categorySlug of [...singleCategory, ...multiCategories]) {
    if (!SLUG_RE.test(categorySlug)) {
      return { ok: false, error: `Invalid category slug: "${categorySlug}"` }
    }
    tags.add('categories')
    paths.add(`/collections/${categorySlug}`)
  }

  const rawTags = normalizeStringArray(body.tags, 'tags')
  if (!Array.isArray(rawTags)) return { ok: false, error: rawTags.error }
  for (const tag of rawTags) {
    if (!TAG_RE.test(tag)) {
      return { ok: false, error: `Invalid cache tag: "${tag}"` }
    }
    tags.add(tag)
  }

  const rawPaths = normalizeStringArray(body.paths, 'paths')
  if (!Array.isArray(rawPaths)) return { ok: false, error: rawPaths.error }
  for (const path of rawPaths) {
    if (!path.startsWith('/') || path.includes('..')) {
      return { ok: false, error: `Invalid path: "${path}"` }
    }
    paths.add(path)
  }

  if (body.invalidateShelf === true) {
    tags.add('catalog-shelf')
  }

  const allProducts = body.allProducts === true
  if (allProducts) {
    tags.add('products')
    tags.add('catalog-shelf')
  }

  if (tags.size === 0 && paths.size === 0 && !allProducts) {
    return {
      ok: false,
      error:
        'Provide at least one of: slug, slugs, categorySlug, categorySlugs, tags, paths, invalidateShelf, or allProducts',
    }
  }

  const skipIndexNow = body.skipIndexNow === true

  return {
    ok: true,
    plan: {
      tags: [...tags],
      paths: [...paths],
      allProducts,
      skipIndexNow,
    },
  }
}

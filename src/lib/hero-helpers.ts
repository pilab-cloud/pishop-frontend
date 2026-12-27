import {
  getShortSummary,
  parseStructuredDescription,
  stripHtmlPreservingLines,
} from './product-format.ts'

const INTERNAL_HERO_SPEC_LABEL = /^(termékkód|cikkszám|sku|készlet|stock|barcode)$/i
const LOCALHOST_URL_RE = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i

export function resolveHeroHeading(
  product: { name: string; category?: { name?: string | null } | null },
  overrideTitle?: string | null,
  fallbackKicker = 'Featured',
): { kicker: string | null; title: string } {
  const title = (overrideTitle?.trim() || product.name || '').trim()
  const rawKicker = (product.category?.name?.trim() || fallbackKicker).trim()

  if (!rawKicker || rawKicker.toLowerCase() === title.toLowerCase()) {
    return { kicker: null, title }
  }

  return { kicker: rawKicker, title }
}

export function resolveHeroBadge(
  badgeText: string | null | undefined,
  formattedPrice: string | null | undefined,
  defaultLabel = 'Best price:',
): { label: string; price: string | null } {
  const trimmed = badgeText?.trim() || ''
  const cleanPrice = formattedPrice?.trim() || null

  if (!trimmed) {
    return { label: defaultLabel, price: cleanPrice }
  }

  if (/\d/.test(trimmed) && !trimmed.endsWith(':')) {
    return { label: trimmed, price: null }
  }

  return { label: trimmed, price: cleanPrice }
}

export function resolveHeroSummary(input: {
  product: {
    name: string
    shortDescription?: string | null
    description?: string | null
  }
  overrideTitle?: string | null
  overrideDescription?: string | null
}): string {
  const overrideDesc = input.overrideDescription?.trim()
  if (overrideDesc) {
    return stripHtmlPreservingLines(overrideDesc).replace(/\s*\n+\s*/g, ' ').trim()
  }

  const short = getShortSummary(input.product)
  if (short) {
    return short
  }

  const overrideTitle = input.overrideTitle?.trim()
  if (
    overrideTitle &&
    overrideTitle.toLowerCase() !== (input.product.name || '').trim().toLowerCase()
  ) {
    return ''
  }

  const blocks = parseStructuredDescription(input.product.description)
  const highlights: string[] = []
  for (const block of blocks) {
    if (block.type !== 'list') continue
    for (const item of block.items) {
      if (item.label && INTERNAL_HERO_SPEC_LABEL.test(item.label.trim())) {
        continue
      }
      const text = item.text.trim()
      if (!text) continue
      highlights.push(text)
      if (highlights.length >= 3) break
    }
    if (highlights.length >= 3) break
  }

  return highlights.join(' · ')
}

export function sanitizeStorefrontImageUrl(
  url: string | null | undefined,
  allowLocalhost = false,
): string | null {
  const trimmed = url?.trim()
  if (!trimmed) return null
  if (!allowLocalhost && LOCALHOST_URL_RE.test(trimmed)) {
    return null
  }
  return trimmed
}

export function sanitizeProductImages<
  T extends { images?: Array<{ url?: string | null }> | null },
>(product: T, allowLocalhost = false): T {
  if (!product?.images?.length) return product
  const filtered = product.images.filter((img) =>
    Boolean(sanitizeStorefrontImageUrl(img?.url, allowLocalhost)),
  )
  if (filtered.length === product.images.length) return product
  return { ...product, images: filtered }
}

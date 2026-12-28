import type { Metadata } from 'next'
import type {
  AggregateOffer,
  AggregateRating,
  BreadcrumbList,
  MerchantReturnPolicy,
  Offer,
  OfferShippingDetails,
  Product as SchemaProduct,
  PropertyValue,
  Review,
  UnitPriceSpecification,
  WithContext,
} from 'schema-dts'

import type {
  Product as GraphQLProduct,
  ProductInventory,
  ProductRatingSummary,
  ProductReviewItem,
} from './client/types.ts'
import {
  dedupeTags,
  getFullDescription,
  getShortSummary,
  isPublicSpecKey,
  stripHtmlPreservingLines,
} from './product-format.ts'

export const PRODUCT_SEO_HIDDEN_TAG = 'nextjs-frontend-hidden'

const LOCALHOST_URL_RE = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?(\/|$)/i
const DIGITS_ONLY_RE = /^\d+$/

const KNOWN_BRANDS: ReadonlyArray<{ pattern: RegExp; canonical: string }> = [
  { pattern: /\b(thinkpad|thinkcentre|thinkstation|thinkbook|ideapad|legion|lenovo)\b/i, canonical: 'Lenovo' },
  { pattern: /\b(macbook|imac|ipad|iphone|airpods|apple)\b/i, canonical: 'Apple' },
  { pattern: /\b(latitude|optiplex|precision|xps|inspiron|alienware|dell)\b/i, canonical: 'Dell' },
  { pattern: /\b(elitebook|probook|zbook|prodesk|elitedesk|pavilion|omen|hp|hewlett[- ]packard)\b/i, canonical: 'HP' },
  { pattern: /\b(zenbook|vivobook|rog|tuf|asus)\b/i, canonical: 'ASUS' },
  { pattern: /\b(travelmate|aspire|swift|predator|acer)\b/i, canonical: 'Acer' },
  { pattern: /\b(galaxy|samsung)\b/i, canonical: 'Samsung' },
  { pattern: /\b(surface|xbox|microsoft)\b/i, canonical: 'Microsoft' },
  { pattern: /\b(lifebook|esprimo|celsius|fujitsu)\b/i, canonical: 'Fujitsu' },
  { pattern: /\b(dynabook|portege|tecra|toshiba)\b/i, canonical: 'Toshiba' },
  { pattern: /\b(msi)\b/i, canonical: 'MSI' },
  { pattern: /\b(lg)\b/i, canonical: 'LG' },
  { pattern: /\b(sony|vaio|playstation)\b/i, canonical: 'Sony' },
  { pattern: /\b(raspberry\s*pi)\b/i, canonical: 'Raspberry Pi' },
  { pattern: /\b(logitech)\b/i, canonical: 'Logitech' },
  { pattern: /\b(huawei)\b/i, canonical: 'Huawei' },
  { pattern: /\b(xiaomi|redmi|poco)\b/i, canonical: 'Xiaomi' },
  { pattern: /\b(pixel|google)\b/i, canonical: 'Google' },
  { pattern: /\b(cisco)\b/i, canonical: 'Cisco' },
  { pattern: /\b(ubiquiti|unifi)\b/i, canonical: 'Ubiquiti' },
  { pattern: /\b(mikrotik)\b/i, canonical: 'MikroTik' },
  { pattern: /\b(tp-?link)\b/i, canonical: 'TP-Link' },
  { pattern: /\b(netgear)\b/i, canonical: 'Netgear' },
  { pattern: /\b(synology)\b/i, canonical: 'Synology' },
  { pattern: /\b(qnap)\b/i, canonical: 'QNAP' },
  { pattern: /\b(canon)\b/i, canonical: 'Canon' },
  { pattern: /\b(epson)\b/i, canonical: 'Epson' },
  { pattern: /\b(brother)\b/i, canonical: 'Brother' },
  { pattern: /\b(benq)\b/i, canonical: 'BenQ' },
  { pattern: /\b(philips)\b/i, canonical: 'Philips' },
  { pattern: /\b(aoc)\b/i, canonical: 'AOC' },
  { pattern: /\b(corsair)\b/i, canonical: 'Corsair' },
  { pattern: /\b(kingston)\b/i, canonical: 'Kingston' },
  { pattern: /\b(crucial)\b/i, canonical: 'Crucial' },
  { pattern: /\b(western\s*digital|wd)\b/i, canonical: 'Western Digital' },
  { pattern: /\b(seagate)\b/i, canonical: 'Seagate' },
  { pattern: /\b(sandisk)\b/i, canonical: 'SanDisk' },
  { pattern: /\b(intel)\b/i, canonical: 'Intel' },
  { pattern: /\b(amd|ryzen|radeon)\b/i, canonical: 'AMD' },
  { pattern: /\b(nvidia|geforce)\b/i, canonical: 'NVIDIA' },
]

export interface MerchantSeoConfig {
  country: string
  shippingCountries: string[]
  shippingRateAmount: number
  freeShippingThreshold: number
  handlingDaysMin: number
  handlingDaysMax: number
  transitDaysMin: number
  transitDaysMax: number
  returnWindowDays: number
  returnFeeType: 'FreeReturn' | 'ReturnShippingFees'
}

export interface ProductSeoContext {
  baseUrl: string
  storeName: string
  defaultCurrency?: string
  ogLocale?: string
  twitterCreator?: string
  twitterSite?: string
  allowLocalhostImages?: boolean
  merchant?: Partial<MerchantSeoConfig>
  now?: Date
}

export interface ResolvedOgImage {
  url: string
  width: number
  height: number
  alt: string
  type?: string
}

export interface ProductOgMetaTag {
  property: string
  content: string
}

export interface ProductAvailabilityInfo {
  schemaAvailability:
    | 'https://schema.org/InStock'
    | 'https://schema.org/OutOfStock'
    | 'https://schema.org/BackOrder'
    | 'https://schema.org/Discontinued'
  ogAvailability: 'in stock' | 'out of stock' | 'available for order'
  inStock: boolean
}

export interface ProductConditionInfo {
  schemaCondition:
    | 'https://schema.org/NewCondition'
    | 'https://schema.org/RefurbishedCondition'
    | 'https://schema.org/UsedCondition'
  ogCondition: 'new' | 'refurbished' | 'used'
}

export interface ExtractedGtin {
  field: 'gtin8' | 'gtin12' | 'gtin13' | 'gtin14'
  value: string
}

const DEFAULT_MERCHANT_CONFIG: MerchantSeoConfig = {
  country: 'HU',
  shippingCountries: ['HU'],
  shippingRateAmount: 1490,
  freeShippingThreshold: 50000,
  handlingDaysMin: 0,
  handlingDaysMax: 1,
  transitDaysMin: 1,
  transitDaysMax: 3,
  returnWindowDays: 14,
  returnFeeType: 'ReturnShippingFees',
}

function currencyDecimals(currencyCode: string): number {
  const code = (currencyCode || 'HUF').toUpperCase()
  try {
    const fmt = new Intl.NumberFormat('en', { style: 'currency', currency: code })
    return fmt.resolvedOptions().maximumFractionDigits ?? 2
  } catch {
    return 2
  }
}

/**
 * Converts integer minor-unit Money (e.g. 1599000 HUF -> 15990, 39900 EUR -> 399.00)
 * into a major-unit numeric value.
 */
export function minorUnitsToMajor(amount: number | string, currencyCode = 'HUF'): number {
  const numeric = typeof amount === 'string' ? Number(amount) : amount
  if (!Number.isFinite(numeric)) return 0
  return numeric / 10 ** currencyDecimals(currencyCode)
}

/**
 * Formats integer minor-unit Money into a clean decimal string for Schema.org Offer.price
 * and Open Graph product:price:amount (e.g. "15990" for whole HUF, "399.00" for EUR/USD).
 */
export function formatSeoPrice(amount: number | string, currencyCode = 'HUF'): string {
  const code = (currencyCode || 'HUF').toUpperCase()
  const major = minorUnitsToMajor(amount, code)
  const exp = currencyDecimals(code)
  const isWholeHuf = code === 'HUF' && Math.abs(major - Math.round(major)) < 0.005
  return major.toFixed(isWholeHuf ? 0 : exp)
}

export function normalizeBaseUrl(baseUrl: string): string {
  return baseUrl.replace(/\/+$/, '')
}

export function resolveProductUrl(slug: string, baseUrl: string): string {
  const normalizedBase = normalizeBaseUrl(baseUrl)
  const cleanSlug = slug.replace(/^\/+/, '')
  return `${normalizedBase}/product/${cleanSlug}`
}

/**
 * Resolves a product image URL against `baseUrl` without double-prepending the origin
 * on already-absolute URLs. Rejects non-http(s) URLs and (unless allowed) localhost URLs.
 */
export function resolveProductImageUrl(
  rawUrl: string | null | undefined,
  baseUrl: string,
  allowLocalhost = false,
): string | null {
  const trimmed = rawUrl?.trim()
  if (!trimmed) return null

  let resolved: URL
  try {
    if (/^https?:\/\//i.test(trimmed)) {
      resolved = new URL(trimmed)
    } else if (trimmed.startsWith('//')) {
      const baseProtocol = new URL(baseUrl).protocol
      resolved = new URL(`${baseProtocol}${trimmed}`)
    } else if (trimmed.startsWith('/')) {
      resolved = new URL(trimmed, normalizeBaseUrl(baseUrl))
    } else {
      // Reject non-http(s) schemes like data:, javascript:, blob:
      if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) return null
      resolved = new URL(`/${trimmed}`, normalizeBaseUrl(baseUrl))
    }
  } catch {
    return null
  }

  if (resolved.protocol !== 'http:' && resolved.protocol !== 'https:') {
    return null
  }

  const href = resolved.toString()
  if (!allowLocalhost && LOCALHOST_URL_RE.test(href)) {
    return null
  }

  return href
}

/**
 * Builds the deterministic URL for the dynamically rendered product OG card
 * (`/product/[slug]/og.png`) with a lightweight cache-busting token derived from
 * price, update timestamp, availability, and spec count.
 */
export function buildProductOgCardUrl(
  product: Pick<
    GraphQLProduct,
    'slug' | 'updatedAt' | 'basePrice' | 'compareAtPrice' | 'isActive' | 'specifications'
  >,
  baseUrl: string,
): string {
  const productUrl = resolveProductUrl(product.slug, baseUrl)
  const stamp = product.updatedAt ? Date.parse(product.updatedAt) : Number.NaN
  const parts = [
    Number.isFinite(stamp) ? Math.floor(stamp / 1000).toString(36) : '0',
    Math.round(product.basePrice?.amount ?? 0).toString(36),
    Math.round(product.compareAtPrice?.amount ?? 0).toString(36),
    product.isActive ? '1' : '0',
    (product.specifications?.length ?? 0).toString(36),
  ]
  return `${productUrl}/og.png?v=${parts.join('-')}`
}

export function resolveProductImages(
  product: Pick<
    GraphQLProduct,
    'name' | 'slug' | 'images' | 'updatedAt' | 'basePrice' | 'compareAtPrice' | 'isActive' | 'specifications'
  >,
  baseUrl: string,
  allowLocalhost = false,
): ResolvedOgImage[] {
  const seen = new Set<string>()
  const resolved: ResolvedOgImage[] = []

  for (const image of product.images ?? []) {
    const url = resolveProductImageUrl(image?.url, baseUrl, allowLocalhost)
    if (!url || seen.has(url)) continue
    seen.add(url)
    resolved.push({
      url,
      width: image.width && image.width > 0 ? image.width : 1200,
      height: image.height && image.height > 0 ? image.height : 630,
      alt: image.altText?.trim() || product.name,
    })
  }

  if (resolved.length === 0) {
    resolved.push({
      url: buildProductOgCardUrl(product, baseUrl),
      width: 1200,
      height: 630,
      alt: product.name,
      type: 'image/png',
    })
  }

  return resolved
}

export function truncateMetaDescription(text: string, maxLength = 160): string {
  const normalized = text.replace(/\s+/g, ' ').trim()
  if (!normalized || normalized.length <= maxLength) return normalized
  const slice = normalized.slice(0, maxLength - 1)
  const lastSpace = slice.lastIndexOf(' ')
  const cut = lastSpace >= Math.floor(maxLength * 0.6) ? slice.slice(0, lastSpace) : slice
  return `${cut.replace(/[,.;:\-–—\s]+$/, '')}…`
}

export function buildProductMetaDescription(
  product: Pick<GraphQLProduct, 'name' | 'shortDescription' | 'description' | 'seo'>,
  maxLength = 160,
): string {
  const seoDesc = stripHtmlPreservingLines(product.seo?.description)
  if (seoDesc) return truncateMetaDescription(seoDesc, maxLength)

  const summary = getShortSummary(product)
  if (summary) return truncateMetaDescription(summary, maxLength)

  const full = getFullDescription(product)
  if (full) return truncateMetaDescription(full, maxLength)

  return truncateMetaDescription(product.name, maxLength)
}

export function resolveProductBrand(
  product: Pick<GraphQLProduct, 'name' | 'specifications' | 'tags'>,
  fallbackBrand: string,
): string {
  const specBrand = product.specifications?.find((spec) =>
    /^(brand|manufacturer|gyarto|marka)$/i.test(spec.key.trim()),
  )?.value?.trim()
  if (specBrand) return specBrand

  const tagBrand = product.tags
    ?.find((tag) => /^brand:/i.test(tag.trim()))
    ?.replace(/^brand:/i, '')
    .trim()
  if (tagBrand) return tagBrand

  for (const { pattern, canonical } of KNOWN_BRANDS) {
    if (pattern.test(product.name)) return canonical
  }

  for (const tag of product.tags ?? []) {
    for (const { pattern, canonical } of KNOWN_BRANDS) {
      if (pattern.test(tag)) return canonical
    }
  }

  return fallbackBrand
}

export function resolveProductCondition(
  product: Pick<GraphQLProduct, 'specifications' | 'tags'>,
): ProductConditionInfo | null {
  const condSpec = product.specifications
    ?.find((spec) => spec.key.trim().toLowerCase() === 'condition')
    ?.value?.trim()
    .toLowerCase()

  const tagValues = (product.tags ?? []).map((t) => t.trim().toLowerCase())
  const gradeTag = tagValues.find((t) => t.startsWith('grade:'))?.replace(/^grade:/, '')
  const candidate = condSpec || gradeTag || tagValues.find((t) =>
    ['new', 'uj', 'új', 'refurbished', 'felujitott', 'felújított', 'used', 'hasznalt', 'használt', 'open-box'].includes(t),
  )

  if (!candidate) return null

  if (/^(new|uj|új|brand[- ]?new)$/.test(candidate)) {
    return {
      schemaCondition: 'https://schema.org/NewCondition',
      ogCondition: 'new',
    }
  }

  if (
    /^(refurbished|felujitott|felújított|kivalo|kiváló|nagyon-jo|nagyon jó|jo|jó|grade[- ]?a\+?|a\+?)$/.test(
      candidate,
    )
  ) {
    return {
      schemaCondition: 'https://schema.org/RefurbishedCondition',
      ogCondition: 'refurbished',
    }
  }

  return {
    schemaCondition: 'https://schema.org/UsedCondition',
    ogCondition: 'used',
  }
}

export function resolveProductAvailability(
  isActive: boolean,
  inventory?: ProductInventory | null,
): ProductAvailabilityInfo {
  if (!isActive) {
    return {
      schemaAvailability: 'https://schema.org/OutOfStock',
      ogAvailability: 'out of stock',
      inStock: false,
    }
  }

  const trackQuantity = inventory?.trackQuantity ?? false
  const quantity = inventory?.quantity ?? null
  const allowBackorder = inventory?.allowBackorder ?? false

  if (trackQuantity && quantity !== null && quantity <= 0) {
    if (allowBackorder) {
      return {
        schemaAvailability: 'https://schema.org/BackOrder',
        ogAvailability: 'available for order',
        inStock: true,
      }
    }
    return {
      schemaAvailability: 'https://schema.org/OutOfStock',
      ogAvailability: 'out of stock',
      inStock: false,
    }
  }

  return {
    schemaAvailability: 'https://schema.org/InStock',
    ogAvailability: 'in stock',
    inStock: true,
  }
}

export function extractGtin(
  product: Pick<GraphQLProduct, 'inventory' | 'specifications' | 'variants'>,
): ExtractedGtin | null {
  const candidates: Array<string | undefined | null> = [
    product.inventory?.barcode,
    ...(product.variants?.map((v) => v.inventory?.barcode) ?? []),
    product.specifications?.find((s) => /^(gtin14|gtin13|gtin12|gtin8|gtin|ean|upc|barcode)$/i.test(s.key))
      ?.value,
  ]

  for (const raw of candidates) {
    const cleaned = raw?.replace(/[\s-]+/g, '').trim()
    if (!cleaned || !DIGITS_ONLY_RE.test(cleaned)) continue
    if (cleaned.length === 8) return { field: 'gtin8', value: cleaned }
    if (cleaned.length === 12) return { field: 'gtin12', value: cleaned }
    if (cleaned.length === 13) return { field: 'gtin13', value: cleaned }
    if (cleaned.length === 14) return { field: 'gtin14', value: cleaned }
  }

  return null
}

export function extractMpn(
  product: Pick<GraphQLProduct, 'sku' | 'specifications'>,
): string | undefined {
  const specMpn = product.specifications
    ?.find((s) => /^(mpn|part_?number|manufacturer_?part_?number|model)$/i.test(s.key.trim()))
    ?.value?.trim()
  if (specMpn) return specMpn
  return product.sku?.trim() || undefined
}

export function computePriceValidUntil(now = new Date()): string {
  const nextYear = new Date(Date.UTC(now.getUTCFullYear() + 1, now.getUTCMonth(), now.getUTCDate()))
  return nextYear.toISOString().slice(0, 10)
}

function buildShippingDetails(
  offerMajorPrice: number,
  currencyCode: string,
  merchant: MerchantSeoConfig,
): OfferShippingDetails {
  const isFreeShipping =
    merchant.freeShippingThreshold > 0 && offerMajorPrice >= merchant.freeShippingThreshold
  const rateValue = isFreeShipping ? 0 : merchant.shippingRateAmount

  return {
    '@type': 'OfferShippingDetails',
    shippingRate: {
      '@type': 'MonetaryAmount',
      value: rateValue,
      currency: currencyCode,
    },
    shippingDestination: merchant.shippingCountries.map((country) => ({
      '@type': 'DefinedRegion',
      addressCountry: country,
    })),
    deliveryTime: {
      '@type': 'ShippingDeliveryTime',
      handlingTime: {
        '@type': 'QuantitativeValue',
        minValue: merchant.handlingDaysMin,
        maxValue: merchant.handlingDaysMax,
        unitCode: 'DAY',
      },
      transitTime: {
        '@type': 'QuantitativeValue',
        minValue: merchant.transitDaysMin,
        maxValue: merchant.transitDaysMax,
        unitCode: 'DAY',
      },
    },
  }
}

function buildMerchantReturnPolicy(merchant: MerchantSeoConfig): MerchantReturnPolicy {
  return {
    '@type': 'MerchantReturnPolicy',
    applicableCountry: merchant.country,
    returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
    merchantReturnDays: merchant.returnWindowDays,
    returnMethod: 'https://schema.org/ReturnByMail',
    returnFees:
      merchant.returnFeeType === 'FreeReturn'
        ? 'https://schema.org/FreeReturn'
        : 'https://schema.org/ReturnShippingFees',
  }
}

function buildPriceSpecifications(
  priceAmount: number,
  compareAtAmount: number | undefined,
  currencyCode: string,
): UnitPriceSpecification[] | undefined {
  if (!compareAtAmount || compareAtAmount <= priceAmount) return undefined
  return [
    {
      '@type': 'UnitPriceSpecification',
      price: formatSeoPrice(priceAmount, currencyCode),
      priceCurrency: currencyCode,
    },
    {
      '@type': 'UnitPriceSpecification',
      priceType: 'https://schema.org/StrikethroughPrice',
      price: formatSeoPrice(compareAtAmount, currencyCode),
      priceCurrency: currencyCode,
    },
  ]
}

function buildAggregateRatingAndReviews(
  rating?: ProductRatingSummary | null,
  reviews?: ProductReviewItem[] | null,
): { aggregateRating?: AggregateRating; review?: Review[] } {
  const validReviews = (reviews ?? []).filter(
    (r) =>
      Boolean(r?.authorName?.trim()) &&
      typeof r.ratingValue === 'number' &&
      Number.isFinite(r.ratingValue) &&
      r.ratingValue >= 1 &&
      r.ratingValue <= 5,
  )

  let aggregateRating: AggregateRating | undefined

  if (
    rating &&
    typeof rating.ratingValue === 'number' &&
    Number.isFinite(rating.ratingValue) &&
    rating.ratingValue >= 1 &&
    rating.ratingValue <= 5 &&
    ((rating.reviewCount && rating.reviewCount > 0) || (rating.ratingCount && rating.ratingCount > 0))
  ) {
    aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: Number(rating.ratingValue.toFixed(2)),
      bestRating: rating.bestRating ?? 5,
      worstRating: rating.worstRating ?? 1,
      ...(rating.reviewCount > 0 ? { reviewCount: Math.round(rating.reviewCount) } : {}),
      ...(rating.ratingCount && rating.ratingCount > 0
        ? { ratingCount: Math.round(rating.ratingCount) }
        : {}),
    }
  } else if (validReviews.length > 0) {
    const avg =
      validReviews.reduce((sum, item) => sum + item.ratingValue, 0) / validReviews.length
    aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: Number(avg.toFixed(2)),
      reviewCount: validReviews.length,
      bestRating: 5,
      worstRating: 1,
    }
  }

  const schemaReviews: Review[] | undefined =
    validReviews.length > 0
      ? validReviews.map((item) => ({
          '@type': 'Review',
          author: {
            '@type': 'Person',
            name: item.authorName.trim(),
          },
          reviewRating: {
            '@type': 'Rating',
            ratingValue: item.ratingValue,
            bestRating: 5,
            worstRating: 1,
          },
          ...(item.title?.trim() ? { name: item.title.trim() } : {}),
          ...(item.body?.trim() ? { reviewBody: stripHtmlPreservingLines(item.body) } : {}),
          ...(item.createdAt ? { datePublished: item.createdAt.slice(0, 10) } : {}),
        }))
      : undefined

  return {
    ...(aggregateRating ? { aggregateRating } : {}),
    ...(schemaReviews ? { review: schemaReviews } : {}),
  }
}

export function buildProductOgMetaTags(
  product: GraphQLProduct,
  context: ProductSeoContext,
): ProductOgMetaTag[] {
  const currency = (product.basePrice.currencyCode || context.defaultCurrency || 'HUF').toUpperCase()
  const availability = resolveProductAvailability(product.isActive, product.inventory)
  const condition = resolveProductCondition(product)
  const brand = resolveProductBrand(product, context.storeName)

  const tags: ProductOgMetaTag[] = [
    { property: 'og:type', content: 'product' },
    { property: 'product:price:amount', content: formatSeoPrice(product.basePrice.amount, currency) },
    { property: 'product:price:currency', content: currency },
    { property: 'product:availability', content: availability.ogAvailability },
    { property: 'product:brand', content: brand },
    { property: 'product:retailer_item_id', content: product.sku || product.id },
  ]

  if (condition) {
    tags.push({ property: 'product:condition', content: condition.ogCondition })
  }

  if (product.category?.name) {
    tags.push({ property: 'product:category', content: product.category.name })
  }

  return tags
}

export function buildProductMetadata(
  product: GraphQLProduct,
  context: ProductSeoContext,
): Metadata {
  const productUrl = resolveProductUrl(product.slug, context.baseUrl)
  const indexable =
    product.isActive !== false && !(product.tags ?? []).includes(PRODUCT_SEO_HIDDEN_TAG)
  const title = product.seo?.title?.trim() || product.name
  const description = buildProductMetaDescription(product)
  const ogCardImage: ResolvedOgImage = {
    url: buildProductOgCardUrl(product, context.baseUrl),
    width: 1200,
    height: 630,
    alt: product.name,
    type: 'image/png',
  }
  const keywords = product.seo?.keywords?.length
    ? dedupeTags(product.seo.keywords)
    : dedupeTags([
        ...(product.tags ?? []).filter((t) => t !== PRODUCT_SEO_HIDDEN_TAG),
        ...(product.category?.name ? [product.category.name] : []),
      ])

  const twitterCreator = context.twitterCreator?.trim()
  const twitterSite = context.twitterSite?.trim()

  return {
    title,
    description,
    ...(keywords.length > 0 ? { keywords } : {}),
    alternates: {
      canonical: productUrl,
    },
    robots: {
      index: indexable,
      follow: indexable,
      ...(indexable
        ? {
            'max-image-preview': 'large' as const,
            'max-snippet': -1,
            'max-video-preview': -1,
          }
        : {}),
      googleBot: {
        index: indexable,
        follow: indexable,
        'max-image-preview': 'large',
        'max-snippet': -1,
        'max-video-preview': -1,
      },
    },
    openGraph: {
      title,
      description,
      url: productUrl,
      siteName: context.storeName,
      ...(context.ogLocale ? { locale: context.ogLocale } : {}),
      images: [ogCardImage],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [
        {
          url: ogCardImage.url,
          alt: ogCardImage.alt,
        },
      ],
      ...(twitterCreator?.startsWith('@') ? { creator: twitterCreator } : {}),
      ...(twitterSite?.startsWith('@') ? { site: twitterSite } : {}),
    },
  }
}

export function buildProductJsonLd(
  product: GraphQLProduct,
  context: ProductSeoContext,
): WithContext<SchemaProduct> {
  const baseUrl = normalizeBaseUrl(context.baseUrl)
  const productUrl = resolveProductUrl(product.slug, baseUrl)
  const merchant: MerchantSeoConfig = {
    ...DEFAULT_MERCHANT_CONFIG,
    ...context.merchant,
  }
  const currency = (product.basePrice.currencyCode || context.defaultCurrency || 'HUF').toUpperCase()
  const images = resolveProductImages(product, baseUrl, context.allowLocalhostImages)
  const brand = resolveProductBrand(product, context.storeName)
  const condition = resolveProductCondition(product)
  const availability = resolveProductAvailability(product.isActive, product.inventory)
  const gtin = extractGtin(product)
  const mpn = extractMpn(product)
  const priceValidUntil = computePriceValidUntil(context.now)
  const description = getFullDescription(product) || buildProductMetaDescription(product, 500)
  const returnPolicy = buildMerchantReturnPolicy(merchant)

  const seller = {
    '@type': 'Organization' as const,
    name: context.storeName,
    url: `${baseUrl}/`,
  }

  const buildOffer = (params: {
    priceAmount: number
    compareAtAmount?: number
    offerCurrency: string
    sku?: string
    name?: string
    url: string
    offerAvailability: ProductAvailabilityInfo
  }): Offer => {
    const majorPrice = minorUnitsToMajor(params.priceAmount, params.offerCurrency)
    const priceSpec = buildPriceSpecifications(
      params.priceAmount,
      params.compareAtAmount,
      params.offerCurrency,
    )

    return {
      '@type': 'Offer',
      url: params.url,
      priceCurrency: params.offerCurrency,
      price: formatSeoPrice(params.priceAmount, params.offerCurrency),
      priceValidUntil,
      availability: params.offerAvailability.schemaAvailability,
      ...(condition ? { itemCondition: condition.schemaCondition } : {}),
      ...(params.sku ? { sku: params.sku } : {}),
      ...(params.name ? { name: params.name } : {}),
      ...(priceSpec ? { priceSpecification: priceSpec } : {}),
      seller,
      hasMerchantReturnPolicy: returnPolicy,
      ...(!product.isDigital
        ? { shippingDetails: buildShippingDetails(majorPrice, params.offerCurrency, merchant) }
        : {}),
    }
  }

  const activeVariants = (product.variants ?? []).filter((v) => v && v.isActive !== false)
  let offers: Offer | AggregateOffer

  if (activeVariants.length > 1) {
    const variantOffers = activeVariants.map((variant) => {
      const variantCurrency = (variant.price?.currencyCode || currency).toUpperCase()
      const variantAvailability = resolveProductAvailability(
        product.isActive && variant.isActive,
        variant.inventory ?? product.inventory,
      )
      return buildOffer({
        priceAmount: variant.price.amount,
        compareAtAmount: variant.compareAtPrice?.amount,
        offerCurrency: variantCurrency,
        sku: variant.sku || product.sku,
        name: variant.name,
        url: variant.slug ? `${productUrl}?variant=${encodeURIComponent(variant.slug)}` : productUrl,
        offerAvailability: variantAvailability,
      })
    })

    const amounts = activeVariants.map((v) => v.price.amount)
    const lowAmount = Math.min(...amounts)
    const highAmount = Math.max(...amounts)

    offers = {
      '@type': 'AggregateOffer',
      priceCurrency: currency,
      lowPrice: formatSeoPrice(lowAmount, currency),
      highPrice: formatSeoPrice(highAmount, currency),
      offerCount: variantOffers.length,
      offers: variantOffers,
    }
  } else {
    offers = buildOffer({
      priceAmount: product.basePrice.amount,
      compareAtAmount: product.compareAtPrice?.amount,
      offerCurrency: currency,
      sku: product.sku || product.id,
      url: productUrl,
      offerAvailability: availability,
    })
  }

  const categoryPath = product.category
    ? [product.category.parent?.name, product.category.name].filter(Boolean).join(' > ')
    : product.collections?.[0]?.name

  const additionalProperty: PropertyValue[] = (product.specifications ?? [])
    .filter((spec) => isPublicSpecKey(spec.key) && Boolean(spec.value?.trim()))
    .map((spec) => ({
      '@type': 'PropertyValue',
      name: spec.label?.trim() || spec.key,
      value: spec.unit ? `${spec.value.trim()} ${spec.unit.trim()}` : spec.value.trim(),
    }))

  const { aggregateRating, review } = buildAggregateRatingAndReviews(
    product.rating,
    product.reviews,
  )

  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': `${productUrl}#product`,
    name: product.name,
    description,
    url: productUrl,
    image: images.map((img) => img.url),
    sku: product.sku || product.id,
    ...(mpn ? { mpn } : {}),
    ...(gtin ? { [gtin.field]: gtin.value } : {}),
    brand: {
      '@type': 'Brand',
      name: brand,
    },
    ...(categoryPath ? { category: categoryPath } : {}),
    ...(condition ? { itemCondition: condition.schemaCondition } : {}),
    ...(typeof product.weight === 'number' && product.weight > 0
      ? {
          weight: {
            '@type': 'QuantitativeValue',
            value: product.weight,
            unitCode: 'GRM',
          },
        }
      : {}),
    ...(additionalProperty.length > 0 ? { additionalProperty } : {}),
    offers,
    ...(aggregateRating ? { aggregateRating } : {}),
    ...(review ? { review } : {}),
  }
}

export function buildBreadcrumbJsonLd(
  segments: ReadonlyArray<{ name: string; href: string }>,
  baseUrl: string,
  homeLabel = 'Home',
): WithContext<BreadcrumbList> {
  const normalizedBase = normalizeBaseUrl(baseUrl)
  const items = [
    { name: homeLabel, href: '/' },
    ...segments,
  ]

  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((segment, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: segment.name,
      item:
        segment.href === '/'
          ? `${normalizedBase}/`
          : `${normalizedBase}${segment.href.startsWith('/') ? segment.href : `/${segment.href}`}`,
    })),
  }
}

/**
 * Serializes a JSON-LD object safely for inline `<script type="application/ld+json">`,
 * escaping `<` so `</script>` cannot break out of the script element.
 */
export function safeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c')
}

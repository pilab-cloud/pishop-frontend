import type { Product } from './client/types.ts'
import {
  calculateDiscountPercent,
  humanizeSpecKey,
  isPublicSpecKey,
  pickHighlightSpecs,
} from './product-format.ts'
import {
  minorUnitsToMajor,
  resolveProductAvailability,
  resolveProductBrand,
} from './product-seo.ts'

export const PRODUCT_OG_WIDTH = 1200
export const PRODUCT_OG_HEIGHT = 630

export interface ProductOgSpecItem {
  label: string
  value: string
}

export interface ProductOgCardData {
  brand: string
  category?: string
  title: string
  sku?: string
  priceFormatted: string
  compareAtFormatted?: string
  discountPercent: number | null
  availabilityLabel: string
  availabilityTone: 'inStock' | 'backorder' | 'outOfStock'
  specs: ProductOgSpecItem[]
  rating?: {
    value: string
    count: number
  }
  storeName: string
}

const SPEC_LABELS_HU: Record<string, string> = {
  cpu: 'Processzor',
  cpuFamily: 'Processzor',
  cpuGeneration: 'Generáció',
  memory: 'Memória',
  storage: 'Háttértár',
  screenSize: 'Kijelző',
  resolution: 'Felbontás',
  gpu: 'Videokártya',
  os: 'Rendszer',
  ports: 'Csatlakozók',
  touchscreen: 'Érintőkijelző',
  webcam: 'Webkamera',
  pen: 'Érintőtoll',
  condition: 'Állapot',
  warranty: 'Garancia',
  year: 'Évjárat',
  color: 'Szín',
  weight: 'Súly',
  dimensions: 'Méretek',
}

const SPEC_LABELS_EN: Record<string, string> = {
  cpu: 'Processor',
  cpuFamily: 'Processor',
  cpuGeneration: 'Generation',
  memory: 'Memory',
  storage: 'Storage',
  screenSize: 'Display',
  resolution: 'Resolution',
  gpu: 'Graphics',
  os: 'OS',
  ports: 'Ports',
  touchscreen: 'Touchscreen',
  webcam: 'Webcam',
  pen: 'Stylus',
  condition: 'Condition',
  warranty: 'Warranty',
  year: 'Year',
  color: 'Color',
  weight: 'Weight',
  dimensions: 'Dimensions',
}

const CONDITION_LABELS_HU: Record<string, string> = {
  kivalo: 'Kiváló',
  'nagyon-jo': 'Nagyon jó',
  jo: 'Jó',
  elfogadhato: 'Elfogadható',
  bazar: 'Bazár',
  new: 'Új',
  refurbished: 'Felújított',
  used: 'Használt',
}

const CONDITION_LABELS_EN: Record<string, string> = {
  kivalo: 'Excellent',
  'nagyon-jo': 'Very good',
  jo: 'Good',
  elfogadhato: 'Fair',
  bazar: 'Bazaar',
  new: 'New',
  refurbished: 'Refurbished',
  used: 'Used',
}

export function truncateOgText(text: string, maxLength: number): string {
  const normalized = text.replace(/\s+/g, ' ').trim()
  if (normalized.length <= maxLength) return normalized
  const slice = normalized.slice(0, maxLength - 1)
  const lastSpace = slice.lastIndexOf(' ')
  const cut = lastSpace >= Math.floor(maxLength * 0.55) ? slice.slice(0, lastSpace) : slice
  return `${cut.replace(/[,.;:\-–—\s]+$/, '')}…`
}

export function formatOgMoney(
  amount: number,
  currencyCode = 'HUF',
  locale = 'hu',
): string {
  const code = (currencyCode || 'HUF').toUpperCase()
  const isHu = locale.toLowerCase().startsWith('hu')
  const intlLocale = isHu ? 'hu-HU' : 'en-US'
  const major = minorUnitsToMajor(amount, code)
  const isWholeHuf = code === 'HUF' && Math.abs(major - Math.round(major)) < 0.005

  try {
    const defaultDigits =
      new Intl.NumberFormat('en', { style: 'currency', currency: code }).resolvedOptions()
        .maximumFractionDigits ?? 2
    const digits = isWholeHuf ? 0 : defaultDigits
    return new Intl.NumberFormat(intlLocale, {
      style: 'currency',
      currency: code,
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(major)
  } catch {
    return `${major.toFixed(isWholeHuf ? 0 : 2)} ${code}`
  }
}

function formatSpecLabel(key: string, fallbackLabel: string, isHu: boolean): string {
  const dict = isHu ? SPEC_LABELS_HU : SPEC_LABELS_EN
  if (dict[key]) return dict[key]
  if (fallbackLabel?.trim() && fallbackLabel.trim() !== key) {
    return fallbackLabel.trim()
  }
  return humanizeSpecKey(key)
}

function formatSpecValue(
  key: string,
  value: string,
  unit: string | null | undefined,
  isHu: boolean,
): string {
  const trimmed = value.trim()
  const lower = trimmed.toLowerCase()

  if (key.toLowerCase() === 'condition') {
    const dict = isHu ? CONDITION_LABELS_HU : CONDITION_LABELS_EN
    return dict[lower] ?? trimmed
  }

  if (lower === 'yes' || lower === 'true') return isHu ? 'Igen' : 'Yes'
  if (lower === 'no' || lower === 'false') return isHu ? 'Nem' : 'No'

  if (!unit?.trim()) return trimmed
  const cleanUnit = unit.trim()
  const translatedUnit =
    cleanUnit.toLowerCase() === 'year' || cleanUnit.toLowerCase() === 'years'
      ? isHu
        ? 'év'
        : 'yr'
      : cleanUnit
  return `${trimmed} ${translatedUnit}`
}

export function pickProductOgSpecs(
  product: Pick<Product, 'specifications' | 'options' | 'category' | 'weight'>,
  locale = 'hu',
  maxItems = 6,
): ProductOgSpecItem[] {
  const isHu = locale.toLowerCase().startsWith('hu')
  const items: ProductOgSpecItem[] = []
  const usedKeys = new Set<string>()

  const pushSpec = (key: string, label: string, value: string) => {
    const cleanLabel = truncateOgText(label, 22)
    const cleanValue = truncateOgText(value, 28)
    const dedupeKey = key.toLowerCase()
    if (!cleanLabel || !cleanValue || usedKeys.has(dedupeKey)) return
    usedKeys.add(dedupeKey)
    items.push({ label: cleanLabel, value: cleanValue })
  }

  // 1. Priority technical highlight specs (CPU, RAM, storage, screen, GPU, OS, condition, warranty)
  for (const spec of pickHighlightSpecs(product.specifications, maxItems)) {
    pushSpec(
      spec.key,
      formatSpecLabel(spec.key, spec.label, isHu),
      formatSpecValue(spec.key, spec.value, spec.unit, isHu),
    )
  }

  // 2. Backfill with remaining public specifications for non-laptop items
  if (items.length < maxItems) {
    for (const spec of product.specifications ?? []) {
      if (items.length >= maxItems) break
      if (!isPublicSpecKey(spec.key) || !spec.value?.trim()) continue
      pushSpec(
        spec.key,
        formatSpecLabel(spec.key, spec.label, isHu),
        formatSpecValue(spec.key, spec.value, spec.unit, isHu),
      )
    }
  }

  // 3. Backfill with product options (e.g. Color, Size, Configuration) if specs are sparse
  if (items.length < maxItems) {
    for (const group of product.options ?? []) {
      if (items.length >= maxItems) break
      if (!group?.name?.trim() || !group.values?.length) continue
      pushSpec(`option:${group.name}`, group.name, group.values.slice(0, 3).join(', '))
    }
  }

  // 4. Add weight if still sparse
  if (items.length < maxItems && typeof product.weight === 'number' && product.weight > 0) {
    const formattedWeight =
      product.weight >= 1000
        ? `${(product.weight / 1000).toFixed(2).replace(/\.00$/, '')} kg`
        : `${Math.round(product.weight)} g`
    pushSpec('weight', isHu ? 'Súly' : 'Weight', formattedWeight)
  }

  return items.slice(0, maxItems)
}

export function buildProductOgCardData(
  product: Product,
  options: {
    storeName: string
    locale?: string
    defaultCurrency?: string
  },
): ProductOgCardData {
  const locale = options.locale || 'hu'
  const isHu = locale.toLowerCase().startsWith('hu')
  const currency = (product.basePrice.currencyCode || options.defaultCurrency || 'HUF').toUpperCase()
  const brand = resolveProductBrand(product, options.storeName)
  const availability = resolveProductAvailability(product.isActive, product.inventory)
  const discountPercent = calculateDiscountPercent(
    product.basePrice.amount,
    product.compareAtPrice?.amount,
  )

  const availabilityTone: ProductOgCardData['availabilityTone'] =
    availability.schemaAvailability === 'https://schema.org/InStock'
      ? 'inStock'
      : availability.schemaAvailability === 'https://schema.org/BackOrder'
        ? 'backorder'
        : 'outOfStock'

  const availabilityLabel =
    availabilityTone === 'inStock'
      ? isHu
        ? 'Raktáron'
        : 'In Stock'
      : availabilityTone === 'backorder'
        ? isHu
          ? 'Rendelhető'
          : 'Backorder'
        : isHu
          ? 'Elfogyott'
          : 'Out of Stock'

  let rating: ProductOgCardData['rating']
  if (
    product.rating &&
    product.rating.ratingValue >= 1 &&
    product.rating.ratingValue <= 5 &&
    (product.rating.reviewCount > 0 || (product.rating.ratingCount ?? 0) > 0)
  ) {
    rating = {
      value: product.rating.ratingValue.toFixed(1),
      count: product.rating.reviewCount || product.rating.ratingCount || 0,
    }
  }

  return {
    brand,
    category: product.category?.name || product.collections?.[0]?.name || undefined,
    title: truncateOgText(product.name, 78),
    sku: product.sku?.trim() || undefined,
    priceFormatted: formatOgMoney(product.basePrice.amount, currency, locale),
    compareAtFormatted:
      discountPercent !== null && product.compareAtPrice
        ? formatOgMoney(
            product.compareAtPrice.amount,
            product.compareAtPrice.currencyCode || currency,
            locale,
          )
        : undefined,
    discountPercent,
    availabilityLabel,
    availabilityTone,
    specs: pickProductOgSpecs(product, locale, 6),
    rating,
    storeName: options.storeName,
  }
}

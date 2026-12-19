/**
 * Pure helpers behind the catalog pickers: turning storefront entities into
 * picker rows, searching them, and (de)serializing the stored value. Nothing
 * here imports runtime code so it can be unit tested with `node --test`.
 */

export interface PickerOption {
  /** Stored value (product id, category slug, collection slug). */
  value: string
  title: string
  /** Second line: price, SKU, parent path... */
  subtitle?: string
  /** Small right-aligned hint, e.g. a status or product count. */
  badge?: string
  imageUrl?: string
  /** Nesting level for hierarchical lists (categories). */
  depth?: number
  /** Inactive entities stay selectable but are visibly dimmed. */
  muted?: boolean
}

interface MoneyLike {
  amount: number
  currencyCode: string
}

interface ImageLike {
  url: string
}

interface ProductLike {
  id: string
  name: string
  slug: string
  sku?: string
  isActive?: boolean
  basePrice?: MoneyLike | null
  compareAtPrice?: MoneyLike | null
  images?: ImageLike[] | null
}

interface CategoryLike {
  id: string
  name: string
  slug: string
  isActive?: boolean
  image?: ImageLike | null
  parent?: { id: string } | null
}

interface CollectionLike {
  id: string
  name: string
  slug: string
  isActive?: boolean
  image?: ImageLike | null
}

/** Formats a money amount; falls back to "123 EUR" for unknown currencies. */
export function formatMoney(money: MoneyLike | null | undefined, locale = 'en'): string {
  if (!money || typeof money.amount !== 'number') return ''
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: money.currencyCode,
      maximumFractionDigits: money.amount % 1 === 0 ? 0 : 2,
    }).format(money.amount)
  } catch {
    return `${money.amount} ${money.currencyCode}`
  }
}

export function productToOption(product: ProductLike): PickerOption {
  const price = formatMoney(product.basePrice)
  const onSale =
    product.compareAtPrice && product.basePrice && product.compareAtPrice.amount > product.basePrice.amount

  return {
    value: product.id,
    title: product.name || product.slug,
    subtitle: [price, product.sku].filter(Boolean).join(' · ') || undefined,
    badge: onSale ? 'Sale' : undefined,
    imageUrl: product.images?.[0]?.url,
    muted: product.isActive === false,
  }
}

export function collectionToOption(collection: CollectionLike): PickerOption {
  return {
    value: collection.slug,
    title: collection.name || collection.slug,
    subtitle: collection.slug,
    imageUrl: collection.image?.url,
    muted: collection.isActive === false,
  }
}

/**
 * Flattens categories into a depth-first list (parents before children) with
 * the full path as subtitle, so "Phones › Accessories" is distinguishable from
 * "Cases › Accessories". Orphans whose parent is missing are shown at the root;
 * cycles are cut instead of looping forever.
 */
export function categoriesToOptions(categories: CategoryLike[]): PickerOption[] {
  const byId = new Map(categories.map((category) => [category.id, category]))
  const children = new Map<string | null, CategoryLike[]>()

  for (const category of categories) {
    const parentId = category.parent?.id && byId.has(category.parent.id) ? category.parent.id : null
    const siblings = children.get(parentId) ?? []
    siblings.push(category)
    children.set(parentId, siblings)
  }
  for (const siblings of children.values()) {
    siblings.sort((a, b) => a.name.localeCompare(b.name))
  }

  const out: PickerOption[] = []
  const visited = new Set<string>()

  const walk = (parentId: string | null, depth: number, path: string[]) => {
    for (const category of children.get(parentId) ?? []) {
      if (visited.has(category.id)) continue
      visited.add(category.id)

      out.push({
        value: category.slug,
        title: category.name || category.slug,
        subtitle: path.length ? path.join(' › ') : undefined,
        imageUrl: category.image?.url,
        depth,
        muted: category.isActive === false,
      })
      walk(category.id, depth + 1, [...path, category.name || category.slug])
    }
  }
  walk(null, 0, [])

  // Anything left is part of a cycle; keep it reachable.
  for (const category of categories) {
    if (!visited.has(category.id)) {
      visited.add(category.id)
      out.push({ value: category.slug, title: category.name || category.slug, depth: 0, muted: category.isActive === false })
    }
  }

  return out
}

const fold = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()

/** Accent- and case-insensitive match of every query word against title/subtitle/value. */
export function filterOptions(options: PickerOption[], query: string): PickerOption[] {
  const words = fold(query).split(/\s+/).filter(Boolean)
  if (words.length === 0) return options

  return options.filter((option) => {
    const haystack = fold(`${option.title} ${option.subtitle ?? ''} ${option.value}`)

    return words.every((word) => haystack.includes(word))
  })
}

/**
 * Multi-selects are stored in a plain text field as a comma-separated list, which
 * is what the old "comma-separated slugs" fields already contained.
 */
export function parseMultiValue(raw: unknown): string[] {
  if (Array.isArray(raw)) return dedupe(raw.map(String))
  if (typeof raw !== 'string') return []

  return dedupe(raw.split(','))
}

export function serializeMultiValue(values: string[]): string {
  return dedupe(values).join(',')
}

function dedupe(values: string[]): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const value of values) {
    const trimmed = value.trim()
    if (trimmed && !seen.has(trimmed)) {
      seen.add(trimmed)
      out.push(trimmed)
    }
  }

  return out
}

/** Adds or removes `value`, preserving order; used by the multi-select toggle. */
export function toggleValue(values: string[], value: string): string[] {
  return values.includes(value) ? values.filter((v) => v !== value) : [...values, value]
}

/** Moves the item at `from` to `to` (clamped); returns a new array. */
export function moveValue(values: string[], from: number, to: number): string[] {
  if (from < 0 || from >= values.length) return values
  const target = Math.min(Math.max(to, 0), values.length - 1)
  if (target === from) return values

  const next = [...values]
  const [item] = next.splice(from, 1)
  next.splice(target, 0, item)

  return next
}

/** Keeps selected values that the loader could not resolve as placeholder rows. */
export function withUnresolved(values: string[], resolved: PickerOption[]): PickerOption[] {
  const byValue = new Map(resolved.map((option) => [option.value, option]))

  return values.map((value) => byValue.get(value) ?? { value, title: value, subtitle: 'Not found in the catalog', muted: true })
}

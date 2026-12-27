export interface ProductSpecLike {
  key: string
  label: string
  value: string
  unit?: string | null
  group?: string | null
}

export type DescriptionBlock =
  | { type: 'heading'; text: string }
  | { type: 'list'; items: Array<{ label?: string; text: string }> }
  | { type: 'paragraph'; text: string }

export const INTERNAL_SPEC_KEYS = new Set([
  'stock',
  'trackInventory',
  'lowStockThreshold',
  'sku',
  'barcode',
  'tax_rate',
  'taxRate',
])

const HIGHLIGHT_PRIORITY: Array<string | string[]> = [
  ['cpuFamily', 'cpu'],
  'memory',
  'storage',
  'screenSize',
  'gpu',
  'os',
  'condition',
  'warranty',
]

export function isPublicSpecKey(key: string): boolean {
  return !INTERNAL_SPEC_KEYS.has(key)
}

export function stripHtmlPreservingLines(raw?: string | null): string {
  if (!raw) return ''
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6]|tr)>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .split('\n')
    .map((line) => line.replace(/[ \t]+$/g, ''))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

export function parseStructuredDescription(raw?: string | null): DescriptionBlock[] {
  const cleaned = stripHtmlPreservingLines(raw)
  if (!cleaned) return []

  const blocks: DescriptionBlock[] = []
  let paragraphLines: string[] = []
  let listItems: Array<{ label?: string; text: string }> = []

  const flushParagraph = () => {
    if (!paragraphLines.length) return
    blocks.push({ type: 'paragraph', text: paragraphLines.join('\n') })
    paragraphLines = []
  }

  const flushList = () => {
    if (!listItems.length) return
    blocks.push({ type: 'list', items: listItems })
    listItems = []
  }

  for (const rawLine of cleaned.split('\n')) {
    const line = rawLine.trim()
    if (!line) {
      flushParagraph()
      flushList()
      continue
    }

    const bulletMatch = line.match(/^(?:[-•*])\s+(.+)$/)
    if (bulletMatch) {
      flushParagraph()
      const content = bulletMatch[1].trim()
      const separatorIdx = content.indexOf(': ')
      if (separatorIdx > 0 && separatorIdx <= 48) {
        listItems.push({
          label: content.slice(0, separatorIdx).trim(),
          text: content.slice(separatorIdx + 2).trim(),
        })
      } else {
        listItems.push({ text: content })
      }
      continue
    }

    flushList()

    if (line.endsWith(':') && line.length <= 64 && !line.includes('. ')) {
      flushParagraph()
      blocks.push({ type: 'heading', text: line.slice(0, -1).trim() })
      continue
    }

    paragraphLines.push(line)
  }

  flushParagraph()
  flushList()
  return blocks
}

export function getShortSummary(product: {
  shortDescription?: string | null
  description?: string | null
}): string {
  const shortText = stripHtmlPreservingLines(product.shortDescription)
  if (shortText) {
    return shortText.replace(/\s*\n+\s*/g, ' ').trim()
  }
  const fullBlocks = parseStructuredDescription(product.description)
  const firstParagraph = fullBlocks.find((block) => block.type === 'paragraph')
  if (firstParagraph && firstParagraph.type === 'paragraph') {
    return firstParagraph.text.replace(/\s*\n+\s*/g, ' ').trim()
  }
  return ''
}

export function getFullDescription(product: {
  description?: string | null
  shortDescription?: string | null
}): string {
  const full = stripHtmlPreservingLines(product.description)
  if (full) return full
  return stripHtmlPreservingLines(product.shortDescription)
}

export function humanizeSpecKey(key: string): string {
  const spaced = key
    .replace(/[_-]+/g, ' ')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .trim()
  if (!spaced) return key
  return spaced
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

export function pickHighlightSpecs<T extends ProductSpecLike>(
  specs?: T[] | null,
  maxItems = 6,
): T[] {
  if (!specs?.length || maxItems <= 0) return []
  const byKey = new Map<string, T>()
  for (const spec of specs) {
    if (!isPublicSpecKey(spec.key) || !spec.value?.trim()) continue
    if (!byKey.has(spec.key)) {
      byKey.set(spec.key, spec)
    }
  }

  const picked: T[] = []
  for (const entry of HIGHLIGHT_PRIORITY) {
    if (picked.length >= maxItems) break
    const candidates = Array.isArray(entry) ? entry : [entry]
    for (const key of candidates) {
      const match = byKey.get(key)
      if (match) {
        picked.push(match)
        break
      }
    }
  }
  return picked
}

export function calculateDiscountPercent(
  baseAmount: number,
  compareAtAmount?: number | null,
): number | null {
  if (!compareAtAmount || baseAmount <= 0 || compareAtAmount <= baseAmount) {
    return null
  }
  return Math.round(((compareAtAmount - baseAmount) / compareAtAmount) * 100)
}

export function dedupeTags(tags?: string[] | null): string[] {
  if (!tags?.length) return []
  const seen = new Set<string>()
  const out: string[] = []
  for (const tag of tags) {
    const trimmed = tag.trim()
    const key = trimmed.toLowerCase()
    if (!key || seen.has(key)) continue
    seen.add(key)
    out.push(trimmed)
  }
  return out
}

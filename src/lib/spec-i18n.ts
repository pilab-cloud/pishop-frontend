import type { TFunction } from 'i18next'

import { humanizeSpecKey } from '@/lib/product-format'

export const translateSpecLabel = (key: string, fallback: string | null | undefined, t: TFunction): string =>
  t(`product.specLabels.${key}`, {
    defaultValue: fallback && fallback !== key ? fallback : humanizeSpecKey(key),
  })

export const translateSpecValue = (
  key: string,
  value: string,
  unit: string | null | undefined,
  t: TFunction,
  fallbackLabel?: string | null,
): string => {
  const trimmed = value.trim()
  const lower = trimmed.toLowerCase()
  if (key === 'condition') {
    return t(`product.conditions.${trimmed}`, {
      defaultValue: fallbackLabel && fallbackLabel.trim() ? fallbackLabel : trimmed,
    })
  }
  if (trimmed === 'Yes' || lower === 'true') return t('product.yes')
  if (trimmed === 'No' || lower === 'false') return t('product.no')
  const display = fallbackLabel && fallbackLabel.trim() ? fallbackLabel.trim() : trimmed
  if (!unit) return display
  const translatedUnit = unit === 'year' ? t('product.unitYear') : unit
  return `${display} ${translatedUnit}`
}

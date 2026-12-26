import { bcp47Locale, storeConfig } from '@/config/store.config'

export interface MoneyInput {
  amount: number | string
  currencyCode?: string | null
}

/**
 * Number of minor-unit decimal digits for a currency (USD=2, EUR=2, HUF=2, JPY=0, KWD=3).
 * Matches `pi-shop-admin/src/lib/money.ts`.
 */
export function currencyExponent(currencyCode: string): number {
  const code = (currencyCode || storeConfig.defaultCurrency).toUpperCase()
  try {
    const format = new Intl.NumberFormat('en', { style: 'currency', currency: code })
    return format.resolvedOptions().maximumFractionDigits ?? 2
  } catch {
    return 2
  }
}

/**
 * Convert an integer minor-unit amount (e.g. 39900 for 399.00) into a major-unit number.
 */
export function minorToMajor(amount: number | string, currencyCode?: string | null): number {
  const code = (currencyCode || storeConfig.defaultCurrency).toUpperCase()
  const numeric = typeof amount === 'string' ? Number(amount) : amount
  if (!Number.isFinite(numeric)) return 0
  return numeric / 10 ** currencyExponent(code)
}

/**
 * Convert a Money value from its native currency to `targetCurrency` using configured FX rates.
 * Both input and output `amount` are integer minor units.
 */
export function convertMoney(
  money: MoneyInput,
  targetCurrency?: string | null,
): { amount: number; currencyCode: string } {
  const sourceCode = (money.currencyCode || storeConfig.defaultCurrency).toUpperCase()
  const targetCode = (targetCurrency || sourceCode).toUpperCase()
  const sourceNumeric = typeof money.amount === 'string' ? Number(money.amount) : money.amount

  if (!Number.isFinite(sourceNumeric)) {
    return { amount: 0, currencyCode: targetCode }
  }

  if (sourceCode === targetCode) {
    return { amount: Math.round(sourceNumeric), currencyCode: targetCode }
  }

  const rates = storeConfig.currencyRatesInHuf
  const sourceRate = rates[sourceCode]
  const targetRate = rates[targetCode]

  if (!sourceRate || !targetRate) {
    return { amount: Math.round(sourceNumeric), currencyCode: sourceCode }
  }

  const sourceMajor = minorToMajor(sourceNumeric, sourceCode)
  const hufValue = sourceMajor * sourceRate
  const targetMajor = hufValue / targetRate
  const targetExp = currencyExponent(targetCode)

  return {
    amount: Math.round(targetMajor * 10 ** targetExp),
    currencyCode: targetCode,
  }
}

export interface FormatMoneyOptions {
  locale?: string
  targetCurrency?: string | null
}

/**
 * Format a minor-unit Money value for display with localized currency formatting.
 * Uses 0 fraction digits for whole HUF amounts and standard digits for EUR/USD.
 */
export function formatMoney(money: MoneyInput, options: FormatMoneyOptions = {}): string {
  const { locale = storeConfig.defaultLocale, targetCurrency } = options
  const converted = convertMoney(money, targetCurrency)
  const code = converted.currencyCode
  const major = minorToMajor(converted.amount, code)
  const intlLocale = bcp47Locale(locale)
  const exponent = currencyExponent(code)
  const isWholeHuf = code === 'HUF' && Math.abs(major - Math.round(major)) < 0.005

  try {
    return new Intl.NumberFormat(intlLocale, {
      style: 'currency',
      currency: code,
      minimumFractionDigits: isWholeHuf ? 0 : exponent,
      maximumFractionDigits: isWholeHuf ? 0 : exponent,
    }).format(major)
  } catch {
    return `${major.toFixed(isWholeHuf ? 0 : exponent)} ${code}`
  }
}

/**
 * Format a minor-unit Money value as a plain decimal string suitable for Schema.org Offer.price
 * and OpenGraph product:price:amount metadata (e.g. "399.00" or "15990").
 */
export function formatSchemaPrice(money: MoneyInput, targetCurrency?: string | null): string {
  const converted = convertMoney(money, targetCurrency)
  const code = converted.currencyCode
  const major = minorToMajor(converted.amount, code)
  const exponent = currencyExponent(code)
  const isWholeHuf = code === 'HUF' && Math.abs(major - Math.round(major)) < 0.005
  return major.toFixed(isWholeHuf ? 0 : exponent)
}

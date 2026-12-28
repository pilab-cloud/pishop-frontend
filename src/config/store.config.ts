const parseCsvEnv = (value: string | undefined, fallback: string[]): string[] => {
  if (!value) return fallback
  const parsed = value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
  return parsed.length > 0 ? parsed : fallback
}

const parseNumberEnv = (value: string | undefined, fallback: number): number => {
  if (!value) return fallback
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback
}

const parseRatesEnv = (value: string | undefined): Record<string, number> => {
  const defaults: Record<string, number> = {
    HUF: 1,
    EUR: 400,
    USD: 370,
    GBP: 470,
  }
  if (!value) return defaults
  try {
    const parsed = JSON.parse(value) as Record<string, unknown>
    const result: Record<string, number> = { ...defaults }
    for (const [code, rate] of Object.entries(parsed)) {
      if (typeof rate === 'number' && Number.isFinite(rate) && rate > 0) {
        result[code.toUpperCase()] = rate
      }
    }
    return result
  } catch {
    return defaults
  }
}

export function getSiteBaseUrl(): string {
  const raw =
    process.env.SITE_BASE_URL ||
    process.env.NEXT_PUBLIC_SERVER_URL ||
    (process.env.NEXT_PUBLIC_DOMAIN_NAME
      ? `https://${process.env.NEXT_PUBLIC_DOMAIN_NAME}`
      : 'https://shop.pilab.hu')

  return raw.replace(/\/+$/, '')
}

export function getSiteFqdn(): string {
  try {
    return new URL(getSiteBaseUrl()).hostname.toLowerCase()
  } catch {
    return 'shop.pilab.hu'
  }
}

export function getReverseDnsPrefix(): string {
  const hostname = getSiteFqdn()
  if (hostname === 'localhost' || hostname === '127.0.0.1' || !hostname.includes('.')) {
    return 'local.pishop'
  }
  return hostname.split('.').reverse().join('.')
}

const BCP47_MAP: Record<string, string> = {
  hu: 'hu-HU',
  en: 'en-US',
  de: 'de-DE',
  sk: 'sk-SK',
  ro: 'ro-RO',
  pl: 'pl-PL',
  cs: 'cs-CZ',
}

export function bcp47Locale(locale: string): string {
  const lower = locale.toLowerCase()
  if (BCP47_MAP[lower]) return BCP47_MAP[lower]
  if (lower.includes('-')) return lower
  return `${lower}-${lower.toUpperCase()}`
}

export function ogLocale(locale: string): string {
  return bcp47Locale(locale).replace('-', '_')
}

const defaultLocale = (process.env.NEXT_PUBLIC_DEFAULT_LOCALE || 'hu').toLowerCase()
const supportedLocales = parseCsvEnv(process.env.NEXT_PUBLIC_SUPPORTED_LOCALES, ['hu', 'en']).map(
  (l) => l.toLowerCase(),
)
if (!supportedLocales.includes(defaultLocale)) {
  supportedLocales.unshift(defaultLocale)
}

const defaultCurrency = (process.env.NEXT_PUBLIC_DEFAULT_CURRENCY || 'HUF').toUpperCase()
const supportedCurrencies = parseCsvEnv(process.env.NEXT_PUBLIC_SUPPORTED_CURRENCIES, [
  'HUF',
  'EUR',
  'USD',
]).map((c) => c.toUpperCase())
if (!supportedCurrencies.includes(defaultCurrency)) {
  supportedCurrencies.unshift(defaultCurrency)
}

export const storeConfig = {
  name: process.env.NEXT_PUBLIC_SITE_NAME || process.env.SITE_NAME || 'PiShop',
  companyName: process.env.COMPANY_NAME || 'Progressive Innovation LAB.',
  defaultLocale,
  supportedLocales,
  defaultCurrency,
  supportedCurrencies,
  currencyRatesInHuf: parseRatesEnv(process.env.NEXT_PUBLIC_CURRENCY_RATES_HUF),
  aiPolicy: {
    allowTraining: process.env.AI_ALLOW_TRAINING === 'true',
    allowSearch: true,
    allowAiInput: true,
  },
  socialLinks: {
    x: process.env.NEXT_PUBLIC_SOCIAL_X || '',
    linkedin: process.env.NEXT_PUBLIC_SOCIAL_LINKEDIN || '',
    instagram: process.env.NEXT_PUBLIC_SOCIAL_INSTAGRAM || '',
    facebook: process.env.NEXT_PUBLIC_SOCIAL_FACEBOOK || '',
  },
  twitter: {
    creator: process.env.TWITTER_CREATOR || '',
    site: process.env.TWITTER_SITE || '',
  },
  merchant: {
    country: (process.env.STORE_COUNTRY || 'HU').toUpperCase(),
    shippingCountries: parseCsvEnv(process.env.STORE_SHIPPING_COUNTRIES, ['HU']).map((c) =>
      c.toUpperCase(),
    ),
    shippingRateAmount: parseNumberEnv(process.env.STORE_SHIPPING_RATE_AMOUNT, 1490),
    freeShippingThreshold: parseNumberEnv(process.env.STORE_FREE_SHIPPING_THRESHOLD, 50000),
    handlingDaysMin: parseNumberEnv(process.env.STORE_HANDLING_DAYS_MIN, 0),
    handlingDaysMax: parseNumberEnv(process.env.STORE_HANDLING_DAYS_MAX, 1),
    transitDaysMin: parseNumberEnv(process.env.STORE_TRANSIT_DAYS_MIN, 1),
    transitDaysMax: parseNumberEnv(process.env.STORE_TRANSIT_DAYS_MAX, 3),
    returnWindowDays: parseNumberEnv(process.env.STORE_RETURN_WINDOW_DAYS, 14),
    returnFeeType:
      process.env.STORE_RETURN_FEE_TYPE === 'FreeReturn' ? 'FreeReturn' : 'ReturnShippingFees',
  },
  bcp47Locale,
  ogLocale,
  getSiteBaseUrl,
  getSiteFqdn,
  getReverseDnsPrefix,
} as const

export type StoreLocale = string
export type StoreCurrency = string

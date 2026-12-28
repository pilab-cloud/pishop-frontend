export const locales = ['en', 'hu'] as const
export type Locale = (typeof locales)[number]

export const defaultLocale: Locale = (locales as readonly string[]).includes(
  process.env.NEXT_PUBLIC_DEFAULT_LOCALE ?? '',
)
  ? (process.env.NEXT_PUBLIC_DEFAULT_LOCALE as Locale)
  : 'en'

export const LOCALE_COOKIE = 'ps_locale'
export const defaultNS = 'common'
export const namespaces = ['common', 'cart', 'consent', 'checkout', 'layout', 'catalog', 'home', 'contact'] as const

export function isLocale(value: string | undefined | null): value is Locale {
  return !!value && (locales as readonly string[]).includes(value)
}

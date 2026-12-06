import { createInstance, type i18n } from 'i18next'
import { defaultLocale, defaultNS, namespaces, type Locale } from './config'
import en from './resources/en'
import hu from './resources/hu'
import { getTenantResources, type TenantResources } from './tenants'

const base = { en, hu } as const

function mergeDeep<T extends Record<string, any>>(
  target: T,
  source: Record<string, any> | undefined,
): T {
  if (!source) return target
  const out: Record<string, any> = { ...target }
  for (const [key, value] of Object.entries(source)) {
    out[key] =
      value && typeof value === 'object' && !Array.isArray(value)
        ? mergeDeep(out[key] ?? {}, value)
        : value
  }
  return out as T
}

/** Builds an isolated i18next instance (safe per request) with tenant overrides applied. */
export function createI18n(
  locale: Locale,
  overrides: TenantResources = getTenantResources(),
): i18n {
  const resources = Object.fromEntries(
    (Object.keys(base) as Locale[]).map((l) => [l, mergeDeep(base[l], overrides[l])]),
  )
  const instance = createInstance()
  void instance.init({
    lng: locale,
    fallbackLng: defaultLocale,
    resources,
    ns: [...namespaces],
    defaultNS,
    interpolation: { escapeValue: false },
    initAsync: false,
    react: { useSuspense: false },
  })
  return instance
}

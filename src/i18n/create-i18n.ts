import { createInstance, type i18n, type Resource } from 'i18next'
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

const mergedResourcesCache = new WeakMap<TenantResources, Resource>()
const serverI18nCache = new Map<string, i18n>()

function getMergedResources(overrides: TenantResources): Resource {
  const cached = mergedResourcesCache.get(overrides)
  if (cached) return cached

  const resources: Resource = Object.fromEntries(
    (Object.keys(base) as Locale[]).map((l) => [l, mergeDeep(base[l], overrides[l])]),
  )
  mergedResourcesCache.set(overrides, resources)
  return resources
}

/** Builds an isolated i18next instance with tenant overrides applied. */
export function createI18n(
  locale: Locale,
  overrides: TenantResources = getTenantResources(),
): i18n {
  const resources = getMergedResources(overrides)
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

/**
 * Returns a cached read-only i18next instance per (tenant, locale) for Server
 * Components (`getFixedT` never mutates instance language).
 */
export function getServerI18n(locale: Locale): i18n {
  const key = `${process.env.NEXT_PUBLIC_TENANT ?? ''}:${locale}`
  const cached = serverI18nCache.get(key)
  if (cached) return cached

  const instance = createI18n(locale)
  serverI18nCache.set(key, instance)
  return instance
}

import type { Locale } from '../config'
import type { Resources } from '../resources/en'

type DeepPartial<T> = { [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K] }

export type TenantResources = Partial<Record<Locale, DeepPartial<Resources>>>

/**
 * Per-tenant/shop copy overrides, merged over the default bundles.
 * Add `tenants/<tenant>.ts` and register it here; selected via NEXT_PUBLIC_TENANT.
 */
const registry: Record<string, TenantResources> = {}

export function getTenantResources(tenant = process.env.NEXT_PUBLIC_TENANT): TenantResources {
  return (tenant && registry[tenant]) || {}
}

/**
 * Tenant selection for the storefront API.
 *
 * The backend resolves the active store from the `X-PiShop-Store` header (ID or
 * slug). The value comes from server-side configuration only, so a browser can
 * never choose another store: the same-origin proxy adds the header itself and
 * ignores whatever the client sent.
 */
export const STORE_HEADER = 'x-pishop-store'

/** Lowercase slug or UUID-like id; rejects anything that could break a header. */
const VALID_STORE = /^[a-z0-9][a-z0-9._-]{0,62}$/i

/**
 * Returns the configured store or undefined when none is set (legacy
 * single-store mode). An invalid value is ignored instead of being forwarded.
 */
export function configuredStore(env: Record<string, string | undefined> = process.env): string | undefined {
  const value = env.PISHOP_STORE?.trim()
  if (!value || !VALID_STORE.test(value)) return undefined

  return value
}

/** Header record to spread into a fetch/Apollo headers object. */
export function storeHeaders(env: Record<string, string | undefined> = process.env): Record<string, string> {
  const store = configuredStore(env)

  return store ? { [STORE_HEADER]: store } : {}
}

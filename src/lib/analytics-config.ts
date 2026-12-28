const GA_MEASUREMENT_ID_RE = /^G-[A-Z0-9]+$/i

/**
 * Resolves the GA4 measurement ID from runtime (`GA_ID`) or build-time
 * (`NEXT_PUBLIC_GA_ID`) environment variables.
 */
export function resolveGaId(
  env: Record<string, string | undefined> = process.env,
): string | undefined {
  const raw = (env.GA_ID || env.NEXT_PUBLIC_GA_ID || '').trim()
  if (!raw || !GA_MEASUREMENT_ID_RE.test(raw)) return undefined
  return raw
}

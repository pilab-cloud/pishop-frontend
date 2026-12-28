export const DEFAULT_BING_SITE_VERIFICATION = '0FB5C984996A1247FF4C3562E4289AE3'

const BING_TOKEN_RE = /^[A-Za-z0-9]{16,64}$/

/**
 * Resolves the Bing Webmaster Tools verification token from runtime env vars.
 * - Explicit `"none"`, `"false"`, or `""` disables verification output.
 * - Unset falls back to the repository's default BingSiteAuth token.
 */
export function resolveBingSiteVerification(
  env: Record<string, string | undefined> = process.env,
): string | null {
  if (!Object.prototype.hasOwnProperty.call(env, 'BING_SITE_VERIFICATION')) {
    return DEFAULT_BING_SITE_VERIFICATION
  }

  const raw = env.BING_SITE_VERIFICATION?.trim()
  if (!raw || raw.toLowerCase() === 'none' || raw.toLowerCase() === 'false') {
    return null
  }

  return BING_TOKEN_RE.test(raw) ? raw : null
}

export function buildBingSiteAuthXml(token: string): string {
  return `<?xml version="1.0"?>\n<users>\n\t<user>${token}</user>\n</users>\n`
}

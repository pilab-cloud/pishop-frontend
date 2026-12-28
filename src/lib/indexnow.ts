export const DEFAULT_INDEXNOW_ENDPOINT = 'https://api.indexnow.org/indexnow'
export const INDEXNOW_MAX_URLS_PER_BATCH = 10_000
export const DEFAULT_INDEXNOW_TIMEOUT_MS = 5_000

const INDEXNOW_KEY_RE = /^[a-zA-Z0-9-]{8,128}$/

export const INDEXNOW_EXCLUDED_PATH_PREFIXES = [
  '/admin',
  '/api',
  '/cart',
  '/checkout',
  '/account',
  '/login',
  '/signup',
  '/order-confirmation',
  '/order-tracking',
  '/wishlist',
  '/next',
  '/_next',
] as const

export interface IndexNowConfig {
  enabled: boolean
  disabledReason?: string
  key: string | null
  host: string
  baseUrl: string
  keyLocation: string | null
  endpoint: string
}

export interface IndexNowBatchResult {
  batchIndex: number
  urlCount: number
  status: number | null
  ok: boolean
  retryAfter?: string
  error?: string
}

export interface IndexNowSubmitResult {
  ok: boolean
  enabled: boolean
  submittedCount: number
  totalUrls: number
  skippedReason?: string
  batches: IndexNowBatchResult[]
}

export interface IndexNowLogger {
  info?: (message: string, meta?: Record<string, unknown>) => void
  warn?: (message: string, meta?: Record<string, unknown>) => void
  error?: (message: string, meta?: Record<string, unknown>) => void
}

export interface SubmitIndexNowOptions {
  config?: IndexNowConfig
  env?: Record<string, string | undefined>
  fetchImpl?: typeof fetch
  timeoutMs?: number
  logger?: IndexNowLogger
}

/**
 * Validates an IndexNow key according to the protocol specification:
 * 8-128 characters containing only ASCII letters, digits, or hyphens.
 */
export function validateIndexNowKey(key: string | null | undefined): string | null {
  const trimmed = key?.trim()
  if (!trimmed || !INDEXNOW_KEY_RE.test(trimmed)) {
    return null
  }
  return trimmed
}

export function isLocalHostName(hostname: string): boolean {
  const lower = hostname.trim().toLowerCase()
  if (!lower) return true
  if (
    lower === 'localhost' ||
    lower === '127.0.0.1' ||
    lower === '::1' ||
    lower === '[::1]' ||
    lower === '0.0.0.0' ||
    lower.endsWith('.local') ||
    lower.endsWith('.localhost')
  ) {
    return true
  }
  return !lower.includes('.')
}

function resolveBaseUrlFromEnv(env: Record<string, string | undefined>): string {
  const raw =
    env.SITE_BASE_URL ||
    env.NEXT_PUBLIC_SERVER_URL ||
    (env.NEXT_PUBLIC_DOMAIN_NAME
      ? `https://${env.NEXT_PUBLIC_DOMAIN_NAME}`
      : 'https://shop.pilab.hu')
  return raw.trim().replace(/\/+$/, '')
}

export function resolveIndexNowConfig(
  env: Record<string, string | undefined> = process.env,
): IndexNowConfig {
  const baseUrl = resolveBaseUrlFromEnv(env)
  let host = ''
  let protocol = ''
  try {
    const parsed = new URL(baseUrl)
    host = parsed.hostname.toLowerCase()
    protocol = parsed.protocol.toLowerCase()
  } catch {
    host = ''
    protocol = ''
  }

  const key = validateIndexNowKey(env.INDEXNOW_KEY)
  const endpoint = env.INDEXNOW_ENDPOINT?.trim() || DEFAULT_INDEXNOW_ENDPOINT
  const keyLocation = key && baseUrl ? `${baseUrl}/${key}.txt` : null

  if (!key) {
    return {
      enabled: false,
      disabledReason: 'INDEXNOW_KEY is missing or invalid',
      key: null,
      host,
      baseUrl,
      keyLocation: null,
      endpoint,
    }
  }

  if (env.INDEXNOW_ENABLED !== 'true') {
    return {
      enabled: false,
      disabledReason: 'INDEXNOW_ENABLED is not "true"',
      key,
      host,
      baseUrl,
      keyLocation,
      endpoint,
    }
  }

  if (!host || isLocalHostName(host)) {
    return {
      enabled: false,
      disabledReason: `Host "${host || 'unknown'}" is not publicly routable`,
      key,
      host,
      baseUrl,
      keyLocation,
      endpoint,
    }
  }

  if (protocol !== 'https:') {
    return {
      enabled: false,
      disabledReason: `Base URL protocol "${protocol || 'unknown'}" must be https:`,
      key,
      host,
      baseUrl,
      keyLocation,
      endpoint,
    }
  }

  return {
    enabled: true,
    key,
    host,
    baseUrl,
    keyLocation,
    endpoint,
  }
}

export function isExcludedIndexNowPath(pathname: string): boolean {
  const normalized = pathname.trim()
  if (!normalized.startsWith('/')) return true
  if (normalized.includes('..')) return true
  return INDEXNOW_EXCLUDED_PATH_PREFIXES.some(
    (prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`),
  )
}

/**
 * Normalizes paths or absolute URLs into deduplicated canonical URLs matching
 * `baseUrl`'s origin, excluding private/non-indexable routes.
 */
export function normalizeIndexNowUrls(
  inputs: ReadonlyArray<string>,
  baseUrl: string,
): string[] {
  let baseOriginUrl: URL
  try {
    baseOriginUrl = new URL(baseUrl)
  } catch {
    return []
  }

  const expectedHost = baseOriginUrl.hostname.toLowerCase()
  const expectedProtocol = baseOriginUrl.protocol.toLowerCase()
  const normalizedBase = baseUrl.replace(/\/+$/, '')
  const seen = new Set<string>()
  const result: string[] = []

  for (const raw of inputs) {
    const trimmed = raw?.trim()
    if (!trimmed) continue

    let parsed: URL
    try {
      if (/^https?:\/\//i.test(trimmed)) {
        parsed = new URL(trimmed)
      } else if (trimmed.startsWith('/')) {
        parsed = new URL(`${normalizedBase}${trimmed}`)
      } else {
        continue
      }
    } catch {
      continue
    }

    if (
      parsed.protocol.toLowerCase() !== expectedProtocol ||
      parsed.hostname.toLowerCase() !== expectedHost
    ) {
      continue
    }

    if (isExcludedIndexNowPath(parsed.pathname)) {
      continue
    }

    parsed.hash = ''
    const canonical = parsed.toString()
    if (seen.has(canonical)) continue
    seen.add(canonical)
    result.push(canonical)
  }

  return result
}

export function chunkIndexNowUrls(
  urls: ReadonlyArray<string>,
  maxPerBatch = INDEXNOW_MAX_URLS_PER_BATCH,
): string[][] {
  const size = Math.max(1, Math.min(INDEXNOW_MAX_URLS_PER_BATCH, Math.floor(maxPerBatch)))
  const chunks: string[][] = []
  for (let i = 0; i < urls.length; i += size) {
    chunks.push(urls.slice(i, i + size))
  }
  return chunks
}

const defaultLogger: IndexNowLogger = {
  info: (msg, meta) => console.info(`[indexnow] ${msg}`, meta ?? ''),
  warn: (msg, meta) => console.warn(`[indexnow] ${msg}`, meta ?? ''),
  error: (msg, meta) => console.error(`[indexnow] ${msg}`, meta ?? ''),
}

/**
 * Submits one or more paths or canonical URLs to the IndexNow API.
 * Never throws on upstream/network errors so callers (CMS hooks, ISR revalidation)
 * remain resilient even if IndexNow is unreachable.
 */
export async function submitToIndexNow(
  inputs: ReadonlyArray<string>,
  options: SubmitIndexNowOptions = {},
): Promise<IndexNowSubmitResult> {
  const config = options.config ?? resolveIndexNowConfig(options.env)
  const logger = options.logger ?? defaultLogger

  if (!config.enabled || !config.key || !config.keyLocation) {
    return {
      ok: true,
      enabled: false,
      submittedCount: 0,
      totalUrls: 0,
      skippedReason: config.disabledReason ?? 'IndexNow is disabled',
      batches: [],
    }
  }

  const urls = normalizeIndexNowUrls(inputs, config.baseUrl)
  if (urls.length === 0) {
    return {
      ok: true,
      enabled: true,
      submittedCount: 0,
      totalUrls: 0,
      skippedReason: 'No eligible public URLs to submit',
      batches: [],
    }
  }

  const fetchImpl = options.fetchImpl ?? fetch
  const timeoutMs = options.timeoutMs ?? DEFAULT_INDEXNOW_TIMEOUT_MS
  const chunks = chunkIndexNowUrls(urls)
  const batches: IndexNowBatchResult[] = []
  let submittedCount = 0
  let allOk = true

  for (let batchIndex = 0; batchIndex < chunks.length; batchIndex++) {
    const urlList = chunks[batchIndex]
    const payload = {
      host: config.host,
      key: config.key,
      keyLocation: config.keyLocation,
      urlList,
    }

    try {
      const response = await fetchImpl(config.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(timeoutMs),
      })

      const status = response.status
      if (status === 200 || status === 202) {
        submittedCount += urlList.length
        batches.push({
          batchIndex,
          urlCount: urlList.length,
          status,
          ok: true,
        })
        logger.info?.('Submitted URLs to IndexNow', {
          status,
          urlCount: urlList.length,
          batchIndex,
          host: config.host,
        })
        continue
      }

      allOk = false
      const retryAfter = response.headers.get('retry-after') || undefined
      let snippet = ''
      try {
        snippet = (await response.text()).slice(0, 200)
      } catch {
        // ignore body read errors
      }

      batches.push({
        batchIndex,
        urlCount: urlList.length,
        status,
        ok: false,
        ...(retryAfter ? { retryAfter } : {}),
        error: snippet || `HTTP ${status}`,
      })

      if (status === 429) {
        logger.warn?.('IndexNow rate-limited (429); aborting remaining batches', {
          status,
          retryAfter,
          batchIndex,
        })
        break
      }

      if (status === 400 || status === 403 || status === 422) {
        logger.error?.('IndexNow rejected submission; check key/host configuration', {
          status,
          error: snippet,
          batchIndex,
          keyLocation: config.keyLocation,
        })
        break
      }

      logger.warn?.('IndexNow returned unexpected status', {
        status,
        error: snippet,
        batchIndex,
      })
    } catch (error) {
      allOk = false
      const message = error instanceof Error ? error.message : String(error)
      batches.push({
        batchIndex,
        urlCount: urlList.length,
        status: null,
        ok: false,
        error: message,
      })
      logger.warn?.('IndexNow request failed', {
        error: message,
        batchIndex,
      })
    }
  }

  return {
    ok: allOk,
    enabled: true,
    submittedCount,
    totalUrls: urls.length,
    batches,
  }
}

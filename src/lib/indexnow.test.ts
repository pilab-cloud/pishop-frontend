import assert from 'node:assert/strict'
import test from 'node:test'
import {
  chunkIndexNowUrls,
  DEFAULT_INDEXNOW_ENDPOINT,
  isExcludedIndexNowPath,
  isLocalHostName,
  normalizeIndexNowUrls,
  resolveIndexNowConfig,
  submitToIndexNow,
  validateIndexNowKey,
} from './indexnow.ts'

const SILENT_LOGGER = {
  info: () => {},
  warn: () => {},
  error: () => {},
}

test('validateIndexNowKey enforces IndexNow key syntax', () => {
  assert.equal(validateIndexNowKey('a1b2c3d4e5f60718293a4b5c6d7e8f90'), 'a1b2c3d4e5f60718293a4b5c6d7e8f90')
  assert.equal(validateIndexNowKey('  my-valid-key-1234  '), 'my-valid-key-1234')
  assert.equal(validateIndexNowKey('short'), null)
  assert.equal(validateIndexNowKey('bad_underscore_key'), null)
  assert.equal(validateIndexNowKey('../etc/passwd'), null)
  assert.equal(validateIndexNowKey('a'.repeat(129)), null)
  assert.equal(validateIndexNowKey(''), null)
  assert.equal(validateIndexNowKey(undefined), null)
})

test('isLocalHostName detects non-public hosts', () => {
  assert.equal(isLocalHostName('localhost'), true)
  assert.equal(isLocalHostName('127.0.0.1'), true)
  assert.equal(isLocalHostName('::1'), true)
  assert.equal(isLocalHostName('frontend.local'), true)
  assert.equal(isLocalHostName('frontend'), true)
  assert.equal(isLocalHostName('shop.pilab.hu'), false)
})

test('resolveIndexNowConfig requires valid key, INDEXNOW_ENABLED=true, and public https host', () => {
  const validEnv = {
    SITE_BASE_URL: 'https://shop.pilab.hu/',
    INDEXNOW_KEY: 'a1b2c3d4e5f60718293a4b5c6d7e8f90',
    INDEXNOW_ENABLED: 'true',
  }

  const enabled = resolveIndexNowConfig(validEnv)
  assert.equal(enabled.enabled, true)
  assert.equal(enabled.host, 'shop.pilab.hu')
  assert.equal(enabled.baseUrl, 'https://shop.pilab.hu')
  assert.equal(
    enabled.keyLocation,
    'https://shop.pilab.hu/a1b2c3d4e5f60718293a4b5c6d7e8f90.txt',
  )
  assert.equal(enabled.endpoint, DEFAULT_INDEXNOW_ENDPOINT)

  const disabledFlag = resolveIndexNowConfig({ ...validEnv, INDEXNOW_ENABLED: 'false' })
  assert.equal(disabledFlag.enabled, false)
  assert.equal(disabledFlag.key, validEnv.INDEXNOW_KEY)

  const localhostGuard = resolveIndexNowConfig({
    ...validEnv,
    SITE_BASE_URL: 'http://localhost:3001',
  })
  assert.equal(localhostGuard.enabled, false)

  const httpGuard = resolveIndexNowConfig({
    ...validEnv,
    SITE_BASE_URL: 'http://shop.pilab.hu',
  })
  assert.equal(httpGuard.enabled, false)
})

test('isExcludedIndexNowPath blocks private and internal routes', () => {
  assert.equal(isExcludedIndexNowPath('/admin'), true)
  assert.equal(isExcludedIndexNowPath('/admin/collections'), true)
  assert.equal(isExcludedIndexNowPath('/api/revalidate'), true)
  assert.equal(isExcludedIndexNowPath('/cart'), true)
  assert.equal(isExcludedIndexNowPath('/checkout'), true)
  assert.equal(isExcludedIndexNowPath('/account/orders'), true)
  assert.equal(isExcludedIndexNowPath('/product/../admin'), true)
  assert.equal(isExcludedIndexNowPath('/product/thinkpad-x1'), false)
  assert.equal(isExcludedIndexNowPath('/collections/laptops'), false)
  assert.equal(isExcludedIndexNowPath('/'), false)
})

test('normalizeIndexNowUrls canonicalizes, deduplicates, and filters invalid/foreign/private URLs', () => {
  const urls = normalizeIndexNowUrls(
    [
      '/',
      '/product/thinkpad-x1#specs',
      'https://shop.pilab.hu/product/thinkpad-x1',
      '/collections/laptops',
      '/cart',
      '/api/health',
      'https://evil.example.com/product/thinkpad-x1',
      'http://shop.pilab.hu/product/insecure',
      'javascript:alert(1)',
      'relative-without-slash',
    ],
    'https://shop.pilab.hu',
  )

  assert.deepEqual(urls, [
    'https://shop.pilab.hu/',
    'https://shop.pilab.hu/product/thinkpad-x1',
    'https://shop.pilab.hu/collections/laptops',
  ])
})

test('chunkIndexNowUrls splits arrays into bounded batches', () => {
  const chunks = chunkIndexNowUrls(['a', 'b', 'c', 'd', 'e'], 2)
  assert.deepEqual(chunks, [['a', 'b'], ['c', 'd'], ['e']])
})

test('submitToIndexNow sends compliant JSON payload and handles 200/202 responses', async () => {
  const calls: Array<{ url: string; init?: RequestInit }> = []
  const fakeFetch: typeof fetch = async (input, init) => {
    calls.push({ url: String(input), init })
    return new Response('', { status: 202 })
  }

  const result = await submitToIndexNow(
    ['/product/thinkpad-x1', '/collections/laptops', '/cart'],
    {
      env: {
        SITE_BASE_URL: 'https://shop.pilab.hu',
        INDEXNOW_KEY: '0123456789abcdef0123456789abcdef',
        INDEXNOW_ENABLED: 'true',
      },
      fetchImpl: fakeFetch,
      logger: SILENT_LOGGER,
    },
  )

  assert.equal(result.ok, true)
  assert.equal(result.enabled, true)
  assert.equal(result.submittedCount, 2)
  assert.equal(result.totalUrls, 2)
  assert.equal(calls.length, 1)
  assert.equal(calls[0]?.url, DEFAULT_INDEXNOW_ENDPOINT)

  const sentBody = JSON.parse(String(calls[0]?.init?.body))
  assert.deepEqual(sentBody, {
    host: 'shop.pilab.hu',
    key: '0123456789abcdef0123456789abcdef',
    keyLocation: 'https://shop.pilab.hu/0123456789abcdef0123456789abcdef.txt',
    urlList: [
      'https://shop.pilab.hu/product/thinkpad-x1',
      'https://shop.pilab.hu/collections/laptops',
    ],
  })
})

test('submitToIndexNow skips silently when disabled and handles 429/network errors without throwing', async () => {
  const disabledResult = await submitToIndexNow(['/product/thinkpad-x1'], {
    env: { SITE_BASE_URL: 'https://shop.pilab.hu' },
    logger: SILENT_LOGGER,
  })
  assert.equal(disabledResult.ok, true)
  assert.equal(disabledResult.enabled, false)
  assert.equal(disabledResult.submittedCount, 0)

  const rateLimited = await submitToIndexNow(['/product/thinkpad-x1'], {
    env: {
      SITE_BASE_URL: 'https://shop.pilab.hu',
      INDEXNOW_KEY: '0123456789abcdef0123456789abcdef',
      INDEXNOW_ENABLED: 'true',
    },
    fetchImpl: async () =>
      new Response('Too many requests', {
        status: 429,
        headers: { 'retry-after': '120' },
      }),
    logger: SILENT_LOGGER,
  })
  assert.equal(rateLimited.ok, false)
  assert.equal(rateLimited.batches[0]?.status, 429)
  assert.equal(rateLimited.batches[0]?.retryAfter, '120')

  const networkError = await submitToIndexNow(['/product/thinkpad-x1'], {
    env: {
      SITE_BASE_URL: 'https://shop.pilab.hu',
      INDEXNOW_KEY: '0123456789abcdef0123456789abcdef',
      INDEXNOW_ENABLED: 'true',
    },
    fetchImpl: async () => {
      throw new Error('connect ETIMEDOUT')
    },
    logger: SILENT_LOGGER,
  })
  assert.equal(networkError.ok, false)
  assert.equal(networkError.batches[0]?.status, null)
  assert.match(networkError.batches[0]?.error ?? '', /ETIMEDOUT/)
})

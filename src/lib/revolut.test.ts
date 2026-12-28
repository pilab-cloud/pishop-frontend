import assert from 'node:assert/strict'
import test from 'node:test'
import {
  buildRevolutMobileRedirectUrls,
  normalizeRevolutMode,
  toRevolutMinorAmount,
} from './revolut.ts'

test('normalizeRevolutMode defaults to sandbox and maps prod variants', () => {
  assert.equal(normalizeRevolutMode(undefined), 'sandbox')
  assert.equal(normalizeRevolutMode(''), 'sandbox')
  assert.equal(normalizeRevolutMode('sandbox'), 'sandbox')
  assert.equal(normalizeRevolutMode('prod'), 'prod')
  assert.equal(normalizeRevolutMode('PRODUCTION'), 'prod')
  assert.equal(normalizeRevolutMode('live'), 'prod')
})

test('toRevolutMinorAmount multiplies HUF by 100 and preserves EUR minor units', () => {
  assert.equal(toRevolutMinorAmount(468990, 'HUF'), 46899000)
  assert.equal(toRevolutMinorAmount(1500, 'huf'), 150000)
  assert.equal(toRevolutMinorAmount(2599, 'EUR'), 2599)
  assert.equal(toRevolutMinorAmount(1000, undefined), 100000)
})

test('buildRevolutMobileRedirectUrls appends complete_checkout and revolut_status', () => {
  const urls = buildRevolutMobileRedirectUrls('https://shop.pilab.hu/checkout', 'sess-123')
  assert.ok(urls)
  assert.equal(
    urls.success,
    'https://shop.pilab.hu/checkout?complete_checkout=sess-123&revolut_status=success',
  )
  assert.equal(
    urls.failure,
    'https://shop.pilab.hu/checkout?complete_checkout=sess-123&revolut_status=failure',
  )
  assert.equal(
    urls.cancel,
    'https://shop.pilab.hu/checkout?complete_checkout=sess-123&revolut_status=cancel',
  )
  assert.equal(buildRevolutMobileRedirectUrls(undefined, 'sess-123'), undefined)
})

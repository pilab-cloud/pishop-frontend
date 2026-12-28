import assert from 'node:assert/strict'
import test from 'node:test'
import { resolveGaId } from './analytics-config.ts'

test('resolveGaId prefers runtime GA_ID over NEXT_PUBLIC_GA_ID', () => {
  assert.equal(
    resolveGaId({ GA_ID: 'G-YSDRZQCND8', NEXT_PUBLIC_GA_ID: 'G-FALLBACK1' }),
    'G-YSDRZQCND8',
  )
})

test('resolveGaId falls back to NEXT_PUBLIC_GA_ID and trims whitespace', () => {
  assert.equal(resolveGaId({ NEXT_PUBLIC_GA_ID: '  G-YSDRZQCND8  ' }), 'G-YSDRZQCND8')
})

test('resolveGaId rejects empty or malformed measurement IDs', () => {
  assert.equal(resolveGaId({}), undefined)
  assert.equal(resolveGaId({ GA_ID: '' }), undefined)
  assert.equal(resolveGaId({ GA_ID: 'change-me' }), undefined)
  assert.equal(resolveGaId({ NEXT_PUBLIC_GA_ID: 'UA-12345-1' }), undefined)
  assert.equal(resolveGaId({ GA_ID: 'G-1234;alert(1)' }), undefined)
})

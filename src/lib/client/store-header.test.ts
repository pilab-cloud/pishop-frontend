import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { STORE_HEADER, configuredStore, storeHeaders } from './store-header.ts'

describe('store header', () => {
  it('is empty when no store is configured', () => {
    assert.deepEqual(storeHeaders({}), {})
    assert.equal(configuredStore({ PISHOP_STORE: '   ' }), undefined)
  })

  it('sends the configured slug or id', () => {
    assert.deepEqual(storeHeaders({ PISHOP_STORE: ' acme ' }), { [STORE_HEADER]: 'acme' })
    assert.equal(configuredStore({ PISHOP_STORE: '3f2b8c1e-aaaa-bbbb-cccc-1234567890ab' }), '3f2b8c1e-aaaa-bbbb-cccc-1234567890ab')
  })

  it('refuses values that could inject headers or are malformed', () => {
    for (const bad of ['a\r\nx-evil: 1', 'a b', '../etc', '-leading', 'x'.repeat(80)]) {
      assert.equal(configuredStore({ PISHOP_STORE: bad }), undefined, bad)
    }
  })
})

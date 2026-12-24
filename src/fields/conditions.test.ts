import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { whenSibling, whenSiblingTruthy } from './conditions.ts'

describe('field conditions', () => {
  it('reads the sibling data, not the document root', () => {
    const condition = whenSibling('source', 'manual')
    // `source` only exists on the block row, never at the document root.
    assert.equal(condition({}, { source: 'manual' }), true)
    assert.equal(condition({ source: 'manual' }, { source: 'auto' }), false)
  })

  it('supports several allowed values and missing data', () => {
    const condition = whenSibling('layout', 'grid', 'masonry')
    assert.equal(condition({}, { layout: 'masonry' }), true)
    assert.equal(condition({}, { layout: 'list' }), false)
    assert.equal(condition({}, undefined as never), false)
  })

  it('checks truthiness for toggles', () => {
    assert.equal(whenSiblingTruthy('isEnabled')({}, { isEnabled: true }), true)
    assert.equal(whenSiblingTruthy('isEnabled')({}, {}), false)
  })
})

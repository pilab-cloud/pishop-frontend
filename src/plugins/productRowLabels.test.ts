import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { decorateProductArrays } from './productRowLabels.ts'

const picker = (name: string) =>
  ({
    name,
    type: 'text',
    admin: { components: { Field: { path: '@/fields/catalog-picker/PickerField#ProductPickerField' } } },
  }) as never

const array = (name: string, fields: unknown[], admin?: unknown) => ({ name, type: 'array', fields, admin }) as never

describe('decorateProductArrays', () => {
  it('labels and collapses arrays of products, including inside blocks and tabs', () => {
    const products = array('products', [picker('productId')]) as { admin?: Record<string, unknown> }
    const other = array('links', [{ name: 'url', type: 'text' }]) as { admin?: Record<string, unknown> }
    const fields = [
      { type: 'tabs', tabs: [{ label: 'Content', fields: [products] }] },
      { type: 'blocks', blocks: [{ slug: 'b', fields: [other] }] },
    ] as never

    decorateProductArrays(fields)

    assert.equal(products.admin?.initCollapsed, true)
    assert.match(JSON.stringify(products.admin), /ProductRowLabel/)
    assert.equal(other.admin, undefined, 'arrays without products are untouched')
  })

  it('finds a picker nested in a row and respects explicit settings', () => {
    const nested = array('items', [{ type: 'row', fields: [picker('product')] }], {
      initCollapsed: false,
      components: { RowLabel: 'custom' },
    }) as { admin: { initCollapsed: boolean; components: { RowLabel: string } } }

    decorateProductArrays([nested] as never)

    assert.equal(nested.admin.initCollapsed, false)
    assert.equal(nested.admin.components.RowLabel, 'custom')
  })

  it('is idempotent and tolerates undefined', () => {
    const products = array('products', [picker('productId')])
    decorateProductArrays([products])
    const first = JSON.stringify(products)
    decorateProductArrays([products])
    assert.equal(JSON.stringify(products), first)
    decorateProductArrays(undefined)
  })
})

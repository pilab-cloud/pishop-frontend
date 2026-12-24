import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { withTabs } from './tabs.ts'

const text = (name: string) => ({ name, type: 'text' }) as never

describe('withTabs', () => {
  it('distributes fields by name, keeps order and defaults to the first tab', () => {
    const [tabsField] = withTabs([text('title'), text('mystery'), text('layout'), text('cta')], {
      Content: ['title'],
      Display: ['layout'],
      'Call to action': ['cta'],
    }) as unknown as [{ type: string; tabs: { label: string; fields: { name: string }[] }[] }]

    assert.equal(tabsField.type, 'tabs')
    assert.deepEqual(
      tabsField.tabs.map((tab) => [tab.label, tab.fields.map((f) => f.name)]),
      [
        ['Content', ['title', 'mystery']],
        ['Display', ['layout']],
        ['Call to action', ['cta']],
      ],
    )
  })

  it('omits empty tabs and never names a tab (data shape stays flat)', () => {
    const [tabsField] = withTabs([text('title')], { Content: ['title'], Display: ['nothing'] }) as unknown as [
      { tabs: { name?: string; label: string }[] },
    ]
    assert.deepEqual(tabsField.tabs.map((tab) => tab.label), ['Content'])
    assert.ok(tabsField.tabs.every((tab) => tab.name === undefined))
  })
})

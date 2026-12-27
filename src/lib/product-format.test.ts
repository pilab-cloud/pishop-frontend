import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import {
  calculateDiscountPercent,
  dedupeTags,
  getFullDescription,
  getShortSummary,
  humanizeSpecKey,
  isPublicSpecKey,
  parseStructuredDescription,
  pickHighlightSpecs,
  stripHtmlPreservingLines,
} from './product-format.ts'

describe('product-format helpers', () => {
  it('strips HTML tags while preserving line breaks', () => {
    const html = '<p>Line one<br/>Line two</p><ul><li>Item A</li><li>Item B</li></ul>'
    assert.equal(stripHtmlPreservingLines(html), 'Line one\nLine two\nItem A\nItem B')
  })

  it('parses Furbify multi-line Műszaki adatok description into heading and labeled list items', () => {
    const raw = [
      'Műszaki adatok:',
      '- Processzor: Intel® Core™ i7-12700H',
      '- Memória: 32GB DDR5',
      '- Háttértár: 512GB (M.2) SSD',
      '- Touch support without colon',
    ].join('\n')

    assert.deepEqual(parseStructuredDescription(raw), [
      { type: 'heading', text: 'Műszaki adatok' },
      {
        type: 'list',
        items: [
          { label: 'Processzor', text: 'Intel® Core™ i7-12700H' },
          { label: 'Memória', text: '32GB DDR5' },
          { label: 'Háttértár', text: '512GB (M.2) SSD' },
          { text: 'Touch support without colon' },
        ],
      },
    ])
  })

  it('parses prose paragraphs separated by blank lines', () => {
    const raw = 'First paragraph.\n\nSecond paragraph line 1\nSecond paragraph line 2'
    assert.deepEqual(parseStructuredDescription(raw), [
      { type: 'paragraph', text: 'First paragraph.' },
      { type: 'paragraph', text: 'Second paragraph line 1\nSecond paragraph line 2' },
    ])
  })

  it('prefers shortDescription for short summary and falls back to first prose paragraph', () => {
    assert.equal(
      getShortSummary({
        shortDescription: 'i7-12700H, 32GB DDR5, 512GB SSD',
        description: 'Műszaki adatok:\n- Processzor: i7-12700H',
      }),
      'i7-12700H, 32GB DDR5, 512GB SSD',
    )

    assert.equal(
      getShortSummary({
        shortDescription: '',
        description: 'Overview intro line.\n\nDetails:\n- Key: Value',
      }),
      'Overview intro line.',
    )

    assert.equal(
      getShortSummary({
        shortDescription: null,
        description: 'Műszaki adatok:\n- Processzor: i7-12700H',
      }),
      '',
    )
  })

  it('prefers description for full description and falls back to shortDescription', () => {
    assert.equal(
      getFullDescription({
        description: 'Műszaki adatok:\n- CPU: i7',
        shortDescription: 'i7, 32GB',
      }),
      'Műszaki adatok:\n- CPU: i7',
    )
    assert.equal(
      getFullDescription({
        description: '   ',
        shortDescription: 'i7, 32GB',
      }),
      'i7, 32GB',
    )
  })

  it('filters internal spec keys and picks up to 6 highlights in priority order', () => {
    assert.equal(isPublicSpecKey('stock'), false)
    assert.equal(isPublicSpecKey('trackInventory'), false)
    assert.equal(isPublicSpecKey('lowStockThreshold'), false)
    assert.equal(isPublicSpecKey('sku'), false)
    assert.equal(isPublicSpecKey('barcode'), false)
    assert.equal(isPublicSpecKey('tax_rate'), false)
    assert.equal(isPublicSpecKey('taxRate'), false)
    assert.equal(isPublicSpecKey('cpu'), true)

    const highlights = pickHighlightSpecs([
      { key: 'stock', label: 'stock', value: '1' },
      { key: 'warranty', label: 'warranty', value: '2', unit: 'year' },
      { key: 'os', label: 'os', value: 'Windows 11 Pro' },
      { key: 'cpu', label: 'cpu', value: 'Intel i7-12700H' },
      { key: 'cpuFamily', label: 'cpuFamily', value: 'Intel Core i7' },
      { key: 'gpu', label: 'gpu', value: 'RTX 3050 Ti' },
      { key: 'memory', label: 'memory', value: '32GB DDR5' },
      { key: 'storage', label: 'storage', value: '512GB SSD' },
      { key: 'screenSize', label: 'screenSize', value: '16"' },
      { key: 'condition', label: 'condition', value: 'nagyon-jo' },
    ])

    assert.deepEqual(
      highlights.map((item) => item.key),
      ['cpuFamily', 'memory', 'storage', 'screenSize', 'gpu', 'os'],
    )
  })

  it('humanizes camelCase and snake_case keys', () => {
    assert.equal(humanizeSpecKey('cpuGeneration'), 'Cpu Generation')
    assert.equal(humanizeSpecKey('screen_size'), 'Screen Size')
  })

  it('computes discount percentage accurately', () => {
    assert.equal(calculateDiscountPercent(414990, 471990), 12)
    assert.equal(calculateDiscountPercent(414990, 414990), null)
    assert.equal(calculateDiscountPercent(414990, 300000), null)
    assert.equal(calculateDiscountPercent(414990, null), null)
    assert.equal(calculateDiscountPercent(0, 1000), null)
  })

  it('deduplicates tags case-insensitively while preserving order', () => {
    assert.deepEqual(dedupeTags(['lenovo', 'laptop', 'furbify', 'laptop', 'LENOVO', '  ']), [
      'lenovo',
      'laptop',
      'furbify',
    ])
  })
})

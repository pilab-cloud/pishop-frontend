import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import type { CategoryTreeNode } from './client/types'
import { flattenShowcaseCategories } from './home-categories.ts'

function node(
  slug: string,
  name: string,
  productCount: number,
  children: CategoryTreeNode[] = [],
): CategoryTreeNode {
  return {
    category: {
      id: slug,
      slug,
      name,
      children: [],
      products: [],
      isActive: true,
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
    },
    level: 0,
    productCount,
    children,
  }
}

describe('flattenShowcaseCategories', () => {
  it('expands multi-child roots and keeps single-child or leaf roots', () => {
    const tree: CategoryTreeNode[] = [
      node('laptops', 'Laptops', 864, [
        node('business-laptops', 'Business Laptops', 420),
        node('ultrabooks', 'Ultrabooks', 210),
        node('empty-child', 'Empty Child', 0),
      ]),
      node('headphones', 'Headphones', 120, [node('over-ear', 'Over-Ear', 120)]),
      node('smartphones', 'Smartphones', 150),
      node('empty-root', 'Empty Root', 0),
    ]

    assert.deepEqual(flattenShowcaseCategories(tree), [
      { slug: 'business-laptops', name: 'Business Laptops', parentName: 'Laptops', productCount: 420 },
      { slug: 'ultrabooks', name: 'Ultrabooks', parentName: 'Laptops', productCount: 210 },
      { slug: 'smartphones', name: 'Smartphones', productCount: 150 },
      { slug: 'headphones', name: 'Headphones', productCount: 120 },
    ])
  })

  it('breaks productCount ties alphabetically and caps results to the limit', () => {
    const tree: CategoryTreeNode[] = [
      node('zeta', 'Zeta', 10),
      node('alpha', 'Alpha', 10),
      node('beta', 'Beta', 25),
      node('gamma', 'Gamma', 5),
    ]

    assert.deepEqual(
      flattenShowcaseCategories(tree, 3).map((c) => c.slug),
      ['beta', 'alpha', 'zeta'],
    )
  })
})

import type { CategoryTreeNode } from './client/types'

export interface ShowcaseCategoryCard {
  slug: string
  name: string
  parentName?: string
  productCount: number
}

/**
 * Flattens the hierarchical category tree into up to `limit` showcase cards
 * for the homepage. Multi-child root categories (such as Laptops) expand into
 * their active child categories so shoppers can jump straight into sub-segments,
 * while single-child or leaf roots render directly.
 */
export function flattenShowcaseCategories(
  tree: CategoryTreeNode[],
  limit = 8,
): ShowcaseCategoryCard[] {
  const cards: ShowcaseCategoryCard[] = []

  for (const root of tree) {
    const activeChildren = (root.children || []).filter((child) => (child.productCount ?? 0) > 0)
    if (activeChildren.length > 1) {
      for (const child of activeChildren) {
        cards.push({
          slug: child.category.slug,
          name: child.category.name,
          parentName: root.category.name,
          productCount: child.productCount ?? 0,
        })
      }
    } else if ((root.productCount ?? 0) > 0) {
      cards.push({
        slug: root.category.slug,
        name: root.category.name,
        productCount: root.productCount ?? 0,
      })
    }
  }

  cards.sort((a, b) => b.productCount - a.productCount || a.name.localeCompare(b.name))
  return cards.slice(0, limit)
}

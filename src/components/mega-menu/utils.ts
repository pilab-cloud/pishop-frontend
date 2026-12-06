import type { CategoryTreeNode } from '@/lib/client/types'
import { groupIntoColumns } from '@pishop/headless/mega-menu'

/** Groups categories into at most `maxColumns` columns for mega-menu layouts. */
export const groupCategoriesIntoColumns = (
  categories: CategoryTreeNode[],
  maxColumns = 4,
): CategoryTreeNode[][] => groupIntoColumns(categories, maxColumns)

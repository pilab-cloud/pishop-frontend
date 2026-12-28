import type { CategoryTreeNode } from '@/lib/client/types'
import { Header, Media } from '@/payload-types'
import { getCachedGlobal } from '@/utilities/getGlobals'
import { HeaderSectionClient } from './header-section-client'

import { client } from '@/lib/client'
import { unstable_cache } from 'next/cache'

const getCategoryTreeForHeader = unstable_cache(
  () => client.getCategoryTree(),
  ['header-category-tree'],
  { revalidate: 300, tags: ['categories'] },
)

export const HeaderSection = async () => {
  const [headerData, categoryTree] = await Promise.all([
    getCachedGlobal('header', 1)() as Promise<Header>,
    getCategoryTreeForHeader().catch((error): CategoryTreeNode[] => {
      console.error('Failed to fetch category tree in HeaderSection:', error)
      return []
    }),
  ])

  const categories = categoryTree.map((node) => ({
    slug: node.category.slug,
    name: node.category.name,
  }))

  const collections = headerData.collectionItems || []

  if (!headerData.navItems) {
    console.log('there are no navItems set in admin')
  }

  const logo = headerData.logo as Media
  const navItems = headerData.navItems || []

  return (
    <HeaderSectionClient
      headerData={headerData}
      categories={categories}
      collections={collections}
      logo={logo}
      navItems={navItems}
      categoryTree={categoryTree}
    />
  )
}

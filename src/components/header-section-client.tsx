'use client'

import type { CategoryTreeNode } from '@/lib/client/types'
import { Header, Media } from '@/payload-types'
import { HeaderSectionDesktop } from './header-section-desktop'
import { HeaderSectionMobile } from './header-section-mobile'

interface HeaderSectionClientProps {
  headerData: Header
  categories: any[]
  collections: any[]
  logo: Media
  navItems: any[]
  categoryTree: CategoryTreeNode[]
}

export const HeaderSectionClient = ({
  headerData,
  categories,
  collections,
  logo,
  navItems,
  categoryTree,
}: HeaderSectionClientProps) => {
  return (
    <header className="sticky top-0 z-40 w-full border-b border-dana-gray/80 bg-dana-dark text-dana-on-dark">
      {/* Mobile / Tablet Header */}
      <HeaderSectionMobile
        headerData={headerData}
        categories={categories}
        collections={collections}
        logo={logo}
        navItems={navItems}
        categoryTree={categoryTree}
      />

      {/* Desktop Header */}
      <HeaderSectionDesktop
        headerData={headerData}
        categories={categories}
        collections={collections}
        logo={logo}
        navItems={navItems}
        categoryTree={categoryTree}
      />
    </header>
  )
}

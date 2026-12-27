'use client'

import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuList,
  NavigationMenuTrigger,
} from '@/components/ui/navigation-menu'
import type { CategoryTreeNode } from '@/lib/client/types'
import { cn } from '@/lib/utils'
import Link from 'next/link'
import { MegaMenu as HeadlessMegaMenu } from '@pishop/headless/mega-menu'
import { CategoryColumn } from './CategoryColumn'
import { FeaturedSection } from './FeaturedSection'

interface MegaMenuProps {
  categoryTree: CategoryTreeNode[]
}

export const MegaMenu = ({ categoryTree }: MegaMenuProps) => {
  return (
    <HeadlessMegaMenu.Root tree={categoryTree}>
      <NavigationMenu>
        <NavigationMenuList>
          <HeadlessMegaMenu.Items<CategoryTreeNode>>
            {({ node, hasChildren, columns }) => {
              const { category, productCount } = node

              // If no children, just show as a link
              if (!hasChildren) {
                return (
                  <NavigationMenuItem key={category.id}>
                    <Link
                      href={`/collections/${category.slug}`}
                      className={cn(
                        `group inline-flex h-10 w-max items-center justify-center bg-transparent`,
                        `px-3 font-heading text-xs font-bold uppercase tracking-wide transition-colors text-white hover:text-primary`,
                        `focus:bg-transparent focus:text-primary focus:outline-none`,
                      )}
                    >
                      {category.name}
                    </Link>
                  </NavigationMenuItem>
                )
              }

              return (
                <NavigationMenuItem key={category.id}>
                  <NavigationMenuTrigger className="h-10 bg-transparent px-3 font-heading text-xs font-bold uppercase tracking-wide text-white hover:bg-transparent hover:text-primary focus:bg-transparent data-[active]:bg-transparent data-[state=open]:bg-transparent data-[state=open]:text-primary">
                    {category.name}
                  </NavigationMenuTrigger>
                  <NavigationMenuContent>
                    <div className="grid w-[800px] gap-3 p-4 md:w-[1000px] md:grid-cols-4 lg:w-[1200px]">
                      {columns.map((column, columnIndex) => (
                        <CategoryColumn key={columnIndex} categories={column} />
                      ))}

                      {/* Featured section or additional info */}
                      <FeaturedSection category={category} productCount={productCount} />
                    </div>
                  </NavigationMenuContent>
                </NavigationMenuItem>
              )
            }}
          </HeadlessMegaMenu.Items>
          <HeadlessMegaMenu.Overflow<CategoryTreeNode>>
            {(overflow) => (
              <NavigationMenuItem>
                <NavigationMenuTrigger className="h-10 bg-transparent px-3 font-heading text-xs font-bold uppercase tracking-wide text-white hover:bg-transparent hover:text-primary focus:bg-transparent data-[state=open]:bg-transparent data-[state=open]:text-primary">
                  More
                </NavigationMenuTrigger>
                <NavigationMenuContent>
                  <ul className="grid w-[600px] grid-cols-3 gap-1 p-4">
                    {overflow.map(({ category }) => (
                      <li key={category.id}>
                        <Link
                          href={`/collections/${category.slug}`}
                          className="block px-3 py-2 text-sm hover:bg-muted hover:text-primary"
                        >
                          {category.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </NavigationMenuContent>
              </NavigationMenuItem>
            )}
          </HeadlessMegaMenu.Overflow>
        </NavigationMenuList>
      </NavigationMenu>
    </HeadlessMegaMenu.Root>
  )
}

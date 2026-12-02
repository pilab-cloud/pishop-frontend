import type { Metadata } from 'next'
import Link from 'next/link'

import { BreadcrumbBar } from '@/components/products/breadcrumb-bar'
import { FancyTitle } from '@/components/fancy-title'
import { SectionDecor } from '@/components/ui/section-decor'
import { client, type Category, type CategoryTreeNode, type Collection } from '@/lib/client'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export const metadata: Metadata = {
  title: 'Shop',
  description: 'Browse every PiShop category and collection.',
}

type CollectionsPageData = {
  categories: Category[]
  collections: Collection[]
}

async function getCatalogNavigation(): Promise<CollectionsPageData> {
  const [tree, collections] = await Promise.all([
    client.getCategoryTree().catch((error) => {
      console.error('Failed to load category tree for /collections:', error)
      return [] as CategoryTreeNode[]
    }),
    client.getCollections({ page: 1, limit: 100 }).catch((error) => {
      console.error('Failed to load collections for /collections:', error)
      return [] as Collection[]
    }),
  ])

  const flatten = (nodes: CategoryTreeNode[]): Category[] =>
    nodes.flatMap((node) => [node.category, ...flatten(node.children || [])])

  return { categories: flatten(tree), collections }
}

export default async function CollectionsPage() {
  const { categories, collections } = await getCatalogNavigation()

  return (
    <>
      <BreadcrumbBar segments={[{ name: 'Shop', href: '/collections' }]} />

      <div className="mx-auto max-w-[1280px] px-5 py-8 md:py-10">
        <section className="mb-10">
          <h1 className="flex items-center text-3xl font-bold uppercase">
            <SectionDecor />
            <FancyTitle label="Shop" />
          </h1>
          <p className="mt-2 text-muted-foreground">
            Browse the full catalog by category or collection.
          </p>
        </section>

        <section className="mb-12">
          <h2 className="mb-5 text-xl font-bold uppercase">
            <FancyTitle label="Categories" />
          </h2>
          {categories.length > 0 ? (
            <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
              {categories.map((category) => (
                <li key={category.id}>
                  <Link
                    href={`/collections/${category.slug}`}
                    className="flex h-full flex-col border border-gray-200 bg-white px-4 py-3 transition-colors hover:border-primary"
                  >
                    <span className="font-medium">{category.name}</span>
                    {category.description && (
                      <span className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                        {category.description}
                      </span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">
              No categories available right now. Please try again later.
            </p>
          )}
        </section>

        <section>
          <h2 className="mb-5 text-xl font-bold uppercase">
            <FancyTitle label="Collections" />
          </h2>
          {collections.length > 0 ? (
            <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
              {collections.map((collection) => (
                <li key={collection.id}>
                  <Link
                    href={`/collections/${collection.slug}`}
                    className="flex h-full flex-col border border-gray-200 bg-white px-4 py-3 transition-colors hover:border-primary"
                  >
                    <span className="font-medium">{collection.name}</span>
                    {collection.description && (
                      <span className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                        {collection.description}
                      </span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">
              No collections available right now. Please try again later.
            </p>
          )}
        </section>

        <div className="mt-10">
          <Link href="/collections/all" className="text-sm font-medium text-primary hover:underline">
            View all products →
          </Link>
        </div>
      </div>
    </>
  )
}

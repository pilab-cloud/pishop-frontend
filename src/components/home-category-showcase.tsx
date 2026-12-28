import { createElement } from 'react'
import Link from 'next/link'
import { unstable_cache } from 'next/cache'
import { ArrowRight } from 'lucide-react'
import { FancyTitle } from '@/components/fancy-title'
import { getCategoryIcon } from '@/components/hero-category-menu/categoryIcon'
import { SectionDecor } from '@/components/ui/section-decor'
import { getT } from '@/i18n/server'
import { client } from '@/lib/client'
import type { CategoryTreeNode } from '@/lib/client/types'
import { flattenShowcaseCategories } from '@/lib/home-categories'

const getShowcaseCategoryTree = unstable_cache(
  () => client.getCategoryTree({ maxDepth: 2, includeCounts: true }),
  ['home-category-showcase-tree'],
  { revalidate: 300, tags: ['categories'] },
)

export async function HomeCategoryShowcase() {
  const [{ t }, tree] = await Promise.all([
    getT('home'),
    getShowcaseCategoryTree().catch((): CategoryTreeNode[] => []),
  ])

  const cards = flattenShowcaseCategories(tree)
  if (cards.length === 0) return null

  return (
    <section className="w-full bg-dana-light-gray py-12 sm:py-14">
      <div className="mx-auto max-w-[1280px] px-5">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="flex items-center font-heading text-2xl font-bold uppercase sm:text-3xl">
              <SectionDecor />
              <FancyTitle label={t('categories.heading')} />
            </h2>
            <p className="mt-1.5 text-sm text-muted-foreground">{t('categories.subtitle')}</p>
          </div>

          <Link
            href="/collections/all"
            className="group inline-flex w-fit items-center gap-1.5 font-heading text-xs font-bold uppercase tracking-wide text-foreground transition-colors hover:text-primary"
          >
            <span>{t('categories.viewAll')}</span>
            <ArrowRight
              className="size-4 transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {cards.map((card) => (
            <Link
              key={card.slug}
              href={`/collections/${card.slug}`}
              aria-label={t('categories.browseCategory', { name: card.name })}
              className="group flex items-center gap-4 border border-border bg-white p-4 transition-all hover:border-cta hover:shadow-popover sm:p-5"
            >
              <span className="flex size-12 shrink-0 items-center justify-center bg-muted text-foreground transition-colors group-hover:bg-dana-darker group-hover:text-primary">
                {createElement(getCategoryIcon(card.name), {
                  className: 'size-5',
                  'aria-hidden': true,
                })}
              </span>
              <div className="min-w-0 flex-1">
                {card.parentName && (
                  <p className="truncate text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    {card.parentName}
                  </p>
                )}
                <h3 className="truncate font-heading text-sm font-bold uppercase text-foreground transition-colors group-hover:text-primary sm:text-base">
                  {card.name}
                </h3>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {t('categories.productCount', { count: card.productCount })}
                </p>
              </div>
              <ArrowRight
                className="hidden size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground sm:block"
                aria-hidden="true"
              />
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}

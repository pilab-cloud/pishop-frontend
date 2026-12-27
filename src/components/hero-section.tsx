import { createElement } from 'react'
import { client } from '@/lib/client'
import { unstable_cache } from 'next/cache'
import { formatCurrency } from '@/lib/formatCurrrency'
import { getT } from '@/i18n/server'
import {
  resolveHeroBadge,
  resolveHeroHeading,
  resolveHeroSummary,
  sanitizeStorefrontImageUrl,
} from '@/lib/hero-helpers'
import Image from 'next/image'
import Link from 'next/link'
import { FaCartPlus } from 'react-icons/fa'
import { HeroImage } from './ui/hero-image'
import { HeroCategoryMenu, type HeroCategoryMenuItem } from './hero-category-menu'
import { getCategoryIcon } from './hero-category-menu/categoryIcon'

const HERO_MENU_MAX_CATEGORIES = 6

export const getHeroCategoryMenuItems = unstable_cache(
  async (): Promise<HeroCategoryMenuItem[]> => {
    try {
      const categoryTree = await client.getCategoryTree({ maxDepth: 2 })
      const topLevel = categoryTree.slice(0, HERO_MENU_MAX_CATEGORIES)

      return await Promise.all(
        topLevel.map(async (node) => {
          let featuredProduct = null
          try {
            const products = await client.getProducts(
              { limit: 1 },
              { category: node.category.slug, isActive: true },
            )
            featuredProduct = products[0] || null
          } catch (error) {
            console.error(
              `Failed to fetch featured product for category ${node.category.slug}:`,
              error,
            )
          }
          return { node, featuredProduct }
        }),
      )
    } catch (error) {
      console.error('Failed to fetch category tree for hero menu:', error)
      return []
    }
  },
  ['hero-category-menu'],
  { revalidate: 300, tags: ['categories', 'products'] },
)

export type HeroSectionProps = {
  productId?: string
  badgeText?: string
  overrideTitle?: string
  overrideDescription?: string
  backgroundImageUrl?: string
}

export const HeroSection = async ({
  productId,
  badgeText,
  overrideTitle,
  overrideDescription,
  backgroundImageUrl,
}: HeroSectionProps = {}) => {
  const [product, heroMenuItems, { t }] = await Promise.all([
    client.getProduct(productId || 'akkumulatorcsipesz-200a-150-mm-piros').catch((error) => {
      console.error('Failed to fetch product:', error)
      return null
    }),
    getHeroCategoryMenuItems(),
    getT('layout'),
  ])

  if (!product) {
    return null
  }

  const isLocalDev =
    process.env.NODE_ENV !== 'production' &&
    /^http:\/\/(localhost|127\.0\.0\.1)\b/i.test(process.env.SITE_BASE_URL || '')

  const rawPrice = product.basePrice?.amount
  const formattedPrice =
    typeof rawPrice === 'number' && rawPrice > 0
      ? formatCurrency(rawPrice, product.basePrice.currencyCode)
      : null
  const badge = resolveHeroBadge(badgeText, formattedPrice, t('hero.bestPrice'))
  const heading = resolveHeroHeading(product, overrideTitle, t('hero.featured'))
  const summary = resolveHeroSummary({ product, overrideTitle, overrideDescription })
  const bgUrl = sanitizeStorefrontImageUrl(backgroundImageUrl, isLocalDev) || '/images/pine-geom.webp'
  const validImgUrl = sanitizeStorefrontImageUrl(product.images?.[0]?.url, isLocalDev)
  const fallbackIconLabel = product.category?.name || product.name

  return (
    <section className="relative h-[480px] w-full overflow-hidden bg-dana-darker sm:h-[520px] lg:h-[580px]">
      {/* Background image with dark gradient overlay */}
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: `url(${bgUrl})` }}
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 bg-gradient-to-t from-dana-darker via-dana-darker/85 to-dana-darker/50 md:bg-gradient-to-r md:from-dana-darker md:via-dana-darker/85 md:to-dana-darker/30"
        aria-hidden="true"
      />

      <HeroCategoryMenu items={heroMenuItems} />

      <div className="relative z-10 mx-auto flex h-full max-w-[1280px] flex-col justify-between px-4 pb-3 pt-4 sm:px-8 sm:pb-4 sm:pt-6 lg:px-12">
        <div className="flex min-h-0 flex-1 flex-col-reverse items-center justify-center gap-3 md:flex-row md:gap-8">
          {/* Left: Text content */}
          <div className="z-10 flex w-full flex-col justify-center text-center md:w-7/12 md:text-left lg:w-1/2 lg:pl-20">
            <div>
              <span className="font-heading text-xs font-bold uppercase tracking-widest text-white sm:text-sm">
                {badge.label}
                {badge.price ? <span className="ml-1.5 text-primary">{badge.price}</span> : null}
              </span>
            </div>

            <div className="mt-1.5 font-heading text-white sm:mt-2">
              {heading.kicker && (
                <span className="block text-xs font-semibold uppercase tracking-widest text-dana-on-dark-muted sm:text-sm lg:text-lg">
                  {heading.kicker}
                </span>
              )}
              <h2 className="mt-0.5 line-clamp-2 text-2xl font-extrabold uppercase leading-tight tracking-tight sm:text-3xl lg:text-5xl">
                {heading.title}
              </h2>
            </div>

            {summary && (
              <p className="mx-auto mt-2 line-clamp-2 max-w-md text-xs leading-relaxed text-dana-on-dark sm:text-sm md:mx-0">
                {summary}
              </p>
            )}

            <div className="mt-4 flex flex-row items-center justify-center gap-3 sm:gap-4 md:justify-start">
              <Link
                href={`/product/${product.slug}`}
                className="inline-flex h-10 items-center justify-center whitespace-nowrap rounded-full bg-dana-gray px-5 font-heading text-xs font-bold uppercase tracking-wide text-white transition-colors hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:h-12 sm:px-7 sm:text-sm"
              >
                <span>{t('hero.viewDetails')}</span>
              </Link>

              <Link
                href={`/product/${product.slug}`}
                className="inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-full border border-white/70 px-5 font-heading text-xs font-bold uppercase tracking-wide text-white transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:h-12 sm:px-7 sm:text-sm"
              >
                <FaCartPlus className="size-4" aria-hidden="true" />
                <span>{t('hero.buyNow')}</span>
              </Link>
            </div>
          </div>

          {/* Right: Product image */}
          <div className="relative z-10 flex w-full shrink-0 items-center justify-center md:w-5/12 lg:w-1/2">
            <div className="relative flex h-36 w-full max-w-[220px] items-center justify-center sm:h-44 sm:max-w-[260px] md:h-64 md:max-w-[320px] lg:h-80 lg:max-w-[400px]">
              {validImgUrl ? (
                <HeroImage className="relative h-full w-full">
                  <Image
                    src={validImgUrl}
                    alt={product.images[0]?.altText || product.name}
                    fill
                    sizes="(min-width: 1024px) 400px, (min-width: 768px) 320px, 220px"
                    className="object-contain"
                    priority
                  />
                </HeroImage>
              ) : (
                <div
                  className="flex h-28 w-28 items-center justify-center rounded-full border border-white/15 bg-white/5 text-primary sm:h-36 sm:w-36 md:h-48 md:w-48"
                  aria-hidden="true"
                >
                  {createElement(getCategoryIcon(fallbackIconLabel), {
                    className: 'size-12 opacity-80 sm:size-16 md:size-20',
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

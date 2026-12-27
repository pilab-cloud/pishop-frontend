import React from 'react'
import type { HeroSliderProps } from '@/payload-types'
import { getCachedProductBySlug } from '@/lib/server-catalog'
import { sanitizeStorefrontImageUrl } from '@/lib/hero-helpers'
import { getHeroCategoryMenuItems } from '@/components/hero-section'
import { HeroCarousel, type HeroCarouselSlide } from '@/components/hero-carousel'

const FALLBACK_PRODUCT_SLUG = 'akkumulatorcsipesz-200a-150-mm-piros'

export const HeroSliderBlock: React.FC<HeroSliderProps> = async (props) => {
  const slides = props.slides ?? []
  if (slides.length === 0) {
    return null
  }

  const isLocalDev =
    process.env.NODE_ENV !== 'production' &&
    /^http:\/\/(localhost|127\.0\.0\.1)\b/i.test(process.env.SITE_BASE_URL || '')

  const menuItems = await getHeroCategoryMenuItems()
  const resolved = await Promise.all(
    slides.map(async (slide) => {
      const product = await getCachedProductBySlug(slide.product || FALLBACK_PRODUCT_SLUG)
      if (!product) return null

      const sanitizedImages = (product.images || []).filter((img) =>
        Boolean(sanitizeStorefrontImageUrl(img?.url, isLocalDev)),
      )
      const bgUrl =
        typeof slide.backgroundImage === 'object' && slide.backgroundImage !== null
          ? sanitizeStorefrontImageUrl(slide.backgroundImage.url, isLocalDev) ?? undefined
          : undefined

      return {
        product: { ...product, images: sanitizedImages },
        badgeText: slide.badgeText || undefined,
        overrideTitle: slide.overrideTitle || undefined,
        overrideDescription: slide.overrideDescription || undefined,
        backgroundImageUrl: bgUrl,
      } satisfies HeroCarouselSlide
    }),
  )

  const carouselSlides: HeroCarouselSlide[] = []
  for (const slide of resolved) {
    if (slide) carouselSlides.push(slide)
  }
  if (carouselSlides.length === 0) {
    return null
  }

  return <HeroCarousel slides={carouselSlides} menuItems={menuItems} />
}

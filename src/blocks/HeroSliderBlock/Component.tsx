import React from 'react'
import type { HeroSliderProps } from '@/payload-types'
import { getCachedProductBySlug } from '@/lib/server-catalog'
import { getHeroCategoryMenuItems } from '@/components/hero-section'
import { HeroCarousel, type HeroCarouselSlide } from '@/components/hero-carousel'

const FALLBACK_PRODUCT_SLUG = 'akkumulatorcsipesz-200a-150-mm-piros'

export const HeroSliderBlock: React.FC<HeroSliderProps> = async (props) => {
  const slides = props.slides ?? []
  if (slides.length === 0) {
    return null
  }

  const menuItems = await getHeroCategoryMenuItems()
  const resolved = await Promise.all(
    slides.map(async (slide) => {
      const product = await getCachedProductBySlug(slide.product || FALLBACK_PRODUCT_SLUG)
      if (!product) return null
      return {
        product,
        badgeText: slide.badgeText || undefined,
        overrideTitle: slide.overrideTitle || undefined,
        overrideDescription: slide.overrideDescription || undefined,
        backgroundImageUrl:
          typeof slide.backgroundImage === 'object' && slide.backgroundImage !== null
            ? slide.backgroundImage.url ?? undefined
            : undefined,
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

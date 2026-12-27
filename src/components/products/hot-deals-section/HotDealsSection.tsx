'use client'

import { FancyTitle } from '@/components/fancy-title'
import { SectionDecor } from '@/components/ui/section-decor'
import { DealContent } from './DealContent'
import { DealImage } from './DealImage'
import { NavigationButtons } from './NavigationButtons'
import { ThumbnailCarousel } from './ThumbnailCarousel'
import { useHotDeals } from './hooks/useHotDeals'
import type { HotDealsSectionProps } from './types'

export const HotDealsSection = ({ products = [], productSlug }: HotDealsSectionProps) => {
  const { currentDeal, currentDealIndex, direction, nextDeal, prevDeal, goToDeal, slideVariants } =
    useHotDeals()

  return (
    <div className="relative overflow-hidden bg-dana-dark text-dana-on-dark">
      <section className="relative mx-auto max-w-[1280px] px-5 py-12 lg:py-16">
        {/* Oval Decor */}
        <div
          className="oval-decor pointer-events-none absolute -left-[10%] -top-[10%] bottom-0 right-0"
          aria-hidden="true"
        />

        <div className="relative z-10 flex flex-col gap-8 lg:flex-row lg:items-center lg:gap-12">
          {/* Media column */}
          <div className="flex flex-col items-center gap-6 sm:flex-row sm:justify-center lg:w-1/2">
            <DealImage
              image={currentDeal.image}
              title={currentDeal.title}
              slideVariants={slideVariants}
              direction={direction}
              currentDealIndex={currentDealIndex}
            />
            <ThumbnailCarousel currentDealIndex={currentDealIndex} onSelectDeal={goToDeal} />
          </div>

          {/* Content column */}
          <div className="flex flex-col gap-5 lg:w-1/2">
            <h2 className="flex items-center font-heading text-2xl font-bold uppercase sm:text-3xl xl:text-5xl">
              <SectionDecor />
              <FancyTitle label="This week's Hot Deals" />
            </h2>

            <DealContent
              deal={currentDeal}
              slideVariants={slideVariants}
              direction={direction}
              currentDealIndex={currentDealIndex}
              productSlug={productSlug}
            />

            <NavigationButtons onPrev={prevDeal} onNext={nextDeal} />
          </div>
        </div>
      </section>
    </div>
  )
}

'use client'

import { createElement, useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { useReducedMotion } from 'framer-motion'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useTranslation } from 'react-i18next'
import { FaCartPlus } from 'react-icons/fa'
import type { Product } from '@/lib/client'
import { productToGaItem, track } from '@/lib/analytics'
import { useConsentStore } from '@/lib/consent'
import { formatCurrency } from '@/lib/formatCurrrency'
import {
  resolveHeroBadge,
  resolveHeroHeading,
  resolveHeroSummary,
  sanitizeStorefrontImageUrl,
} from '@/lib/hero-helpers'
import { cn } from '@/lib/utils'
import { HeroImage } from './ui/hero-image'
import { HeroCategoryMenu, type HeroCategoryMenuItem } from './hero-category-menu'
import { getCategoryIcon } from './hero-category-menu/categoryIcon'

export interface HeroCarouselSlide {
  product: Product
  badgeText?: string
  overrideTitle?: string
  overrideDescription?: string
  backgroundImageUrl?: string
}

interface HeroCarouselProps {
  slides: HeroCarouselSlide[]
  menuItems: HeroCategoryMenuItem[]
}

const AUTO_ADVANCE_MS = 7000
const SWIPE_THRESHOLD_PX = 40
const emptySubscribe = () => () => {}

export function HeroCarousel({ slides, menuItems }: HeroCarouselProps) {
  const { t } = useTranslation('layout')
  const prefersReducedMotion = useReducedMotion()
  const [activeIndex, setActiveIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({})
  const isLocalOrigin = useSyncExternalStore(
    emptySubscribe,
    () => /^(localhost|127\.0\.0\.1)$/i.test(window.location.hostname),
    () => false,
  )
  const touchStartX = useRef<number | null>(null)
  const viewedSlidesRef = useRef<Set<string>>(new Set())
  const analytics = useConsentStore((s) => s.choice?.analytics === true)

  const select = useCallback((index: number) => {
    setActiveIndex(index)
    setPaused(true)
  }, [])

  const prev = useCallback(() => {
    setActiveIndex((current) => (current - 1 + slides.length) % slides.length)
    setPaused(true)
  }, [slides.length])

  const next = useCallback(() => {
    setActiveIndex((current) => (current + 1) % slides.length)
    setPaused(true)
  }, [slides.length])

  useEffect(() => {
    if (paused || prefersReducedMotion || slides.length <= 1) return
    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % slides.length)
    }, AUTO_ADVANCE_MS)
    return () => window.clearInterval(timer)
  }, [paused, prefersReducedMotion, slides.length])

  const safeIndex = slides.length > 0 ? activeIndex % slides.length : 0
  const slide = slides[safeIndex] ?? slides[0]

  useEffect(() => {
    if (!analytics) {
      viewedSlidesRef.current.clear()
      return
    }
    if (!slide) return
    const promoId = `hero-${slide.product.id}-${safeIndex}`
    if (viewedSlidesRef.current.has(promoId)) return
    viewedSlidesRef.current.add(promoId)
    track({
      name: 'view_promotion',
      params: {
        promotion_id: promoId,
        promotion_name: slide.overrideTitle || slide.product.name,
        creative_slot: `hero_slide_${safeIndex + 1}`,
        items: [productToGaItem(slide.product)],
      },
    })
  }, [analytics, safeIndex, slide])

  if (slides.length === 0 || !slide) return null

  const { product } = slide

  const trackHeroSelect = (cta: 'view_details' | 'buy_now') => {
    track({
      name: 'select_promotion',
      params: {
        promotion_id: `hero-${product.id}-${safeIndex}`,
        promotion_name: slide.overrideTitle || product.name,
        creative_slot: `hero_slide_${safeIndex + 1}_${cta}`,
        items: [productToGaItem(product)],
      },
    })
  }

  const rawPrice = product.basePrice?.amount
  const formattedPrice =
    typeof rawPrice === 'number' && rawPrice > 0
      ? formatCurrency(rawPrice, product.basePrice.currencyCode)
      : null
  const badge = resolveHeroBadge(slide.badgeText, formattedPrice, t('hero.bestPrice'))
  const heading = resolveHeroHeading(product, slide.overrideTitle, t('hero.featured'))
  const summary = resolveHeroSummary({
    product,
    overrideTitle: slide.overrideTitle,
    overrideDescription: slide.overrideDescription,
  })

  const rawBgUrl = slide.backgroundImageUrl || '/images/pine-geom.webp'
  const validImgUrl = sanitizeStorefrontImageUrl(product.images?.[0]?.url, isLocalOrigin)
  const showProductImage = Boolean(validImgUrl && !failedUrls[validImgUrl])
  const fallbackIconLabel = product.category?.name || product.name

  const handleTouchStart = (e: React.TouchEvent<HTMLElement>) => {
    touchStartX.current = e.touches[0]?.clientX ?? null
  }

  const handleTouchEnd = (e: React.TouchEvent<HTMLElement>) => {
    if (touchStartX.current === null || slides.length <= 1) return
    const endX = e.changedTouches[0]?.clientX
    if (typeof endX !== 'number') return
    const delta = endX - touchStartX.current
    touchStartX.current = null
    if (delta > SWIPE_THRESHOLD_PX) {
      prev()
    } else if (delta < -SWIPE_THRESHOLD_PX) {
      next()
    }
  }

  return (
    <section
      className="relative h-[480px] w-full overflow-hidden bg-dana-darker sm:h-[520px] lg:h-[580px]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat transition-[background-image] duration-500"
        style={{ backgroundImage: `url(${rawBgUrl})` }}
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 bg-gradient-to-t from-dana-darker via-dana-darker/85 to-dana-darker/50 md:bg-gradient-to-r md:from-dana-darker md:via-dana-darker/85 md:to-dana-darker/30"
        aria-hidden="true"
      />

      <HeroCategoryMenu items={menuItems} />

      <div className="relative z-10 mx-auto flex h-full max-w-[1280px] flex-col justify-between px-4 pb-3 pt-4 sm:px-8 sm:pb-4 sm:pt-6 lg:px-12">
        <div className="flex min-h-0 flex-1 flex-col-reverse items-center justify-center gap-3 md:flex-row md:gap-8">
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
                onClick={() => trackHeroSelect('view_details')}
                className="inline-flex h-10 items-center justify-center whitespace-nowrap rounded-full bg-dana-gray px-5 font-heading text-xs font-bold uppercase tracking-wide text-white transition-colors hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:h-12 sm:px-7 sm:text-sm"
              >
                <span>{t('hero.viewDetails')}</span>
              </Link>

              <Link
                href={`/product/${product.slug}`}
                onClick={() => trackHeroSelect('buy_now')}
                className="inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-full border border-white/70 px-5 font-heading text-xs font-bold uppercase tracking-wide text-white transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:h-12 sm:px-7 sm:text-sm"
              >
                <FaCartPlus className="size-4" aria-hidden="true" />
                <span>{t('hero.buyNow')}</span>
              </Link>
            </div>
          </div>

          <div className="relative z-10 flex w-full shrink-0 items-center justify-center md:w-5/12 lg:w-1/2">
            <div className="relative flex h-36 w-full max-w-[220px] items-center justify-center sm:h-44 sm:max-w-[260px] md:h-64 md:max-w-[320px] lg:h-80 lg:max-w-[400px]">
              {showProductImage && validImgUrl ? (
                <HeroImage key={product.id} className="relative h-full w-full">
                  <Image
                    src={validImgUrl}
                    alt={product.images[0]?.altText || product.name}
                    fill
                    sizes="(min-width: 1024px) 400px, (min-width: 768px) 320px, 220px"
                    className="object-contain"
                    priority={safeIndex === 0}
                    onError={() =>
                      setFailedUrls((prevFailed) => ({ ...prevFailed, [validImgUrl]: true }))
                    }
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

        {slides.length > 1 && (
          <div className="flex shrink-0 items-center justify-center gap-2 pt-2">
            <button
              type="button"
              onClick={prev}
              aria-label={t('hero.prevSlide')}
              className="inline-flex size-8 items-center justify-center rounded-full border border-white/25 bg-dana-dark/70 text-white transition-colors hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <ChevronLeft className="size-4" aria-hidden="true" />
            </button>
            <div className="flex items-center gap-1" role="tablist" aria-label={t('hero.slidesLabel')}>
              {slides.map((item, index) => (
                <button
                  key={`${item.product.id}-${index}`}
                  type="button"
                  role="tab"
                  aria-selected={index === safeIndex}
                  aria-label={`Slide ${index + 1}: ${item.overrideTitle || item.product.name}`}
                  onClick={() => select(index)}
                  className="inline-flex size-8 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <span
                    className={cn(
                      'h-2.5 rounded-full transition-all duration-200',
                      index === safeIndex
                        ? 'w-6 bg-primary ring-2 ring-primary ring-offset-2 ring-offset-dana-darker'
                        : 'w-2.5 bg-white/40 hover:bg-primary',
                    )}
                  />
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={next}
              aria-label={t('hero.nextSlide')}
              className="inline-flex size-8 items-center justify-center rounded-full border border-white/25 bg-dana-dark/70 text-white transition-colors hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <ChevronRight className="size-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </section>
  )
}

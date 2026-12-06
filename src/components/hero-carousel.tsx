'use client'

import { useCallback, useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { FaCartPlus } from 'react-icons/fa'
import type { Product } from '@/lib/client'
import { formatCurrency } from '@/lib/formatCurrrency'
import { HeroImage } from './ui/hero-image'
import { HeroCategoryMenu, type HeroCategoryMenuItem } from './hero-category-menu'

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

export function HeroCarousel({ slides, menuItems }: HeroCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0)
  const [paused, setPaused] = useState(false)

  const select = useCallback((index: number) => {
    setActiveIndex(index)
    setPaused(true)
  }, [])

  useEffect(() => {
    if (paused || slides.length <= 1) return
    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % slides.length)
    }, AUTO_ADVANCE_MS)
    return () => window.clearInterval(timer)
  }, [paused, slides.length])

  useEffect(() => {
    if (activeIndex >= slides.length) {
      setActiveIndex(0)
    }
  }, [activeIndex, slides.length])

  if (slides.length === 0) return null

  const slide = slides[activeIndex] ?? slides[0]
  const { product } = slide

  return (
    <section
      className="relative w-full overflow-hidden bg-dana-darker"
      style={{ minHeight: '600px' }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div
        className="absolute inset-0 bg-cover bg-left-top bg-no-repeat transition-[background-image] duration-500"
        style={{ backgroundImage: `url(${slide.backgroundImageUrl || '/images/bg-slide-show.png'})` }}
      />
      <div className="absolute inset-0 bg-gradient-to-r from-dana-darker via-dana-darker/80 to-transparent" />

      <HeroCategoryMenu items={menuItems} />

      <div className="relative z-10 mx-auto flex h-full min-h-[600px] max-w-[1280px] items-center px-5 py-5 sm:px-12">
        <div className="flex w-full flex-col-reverse items-center gap-8 md:flex-row md:py-0">
          <div className="z-10 flex w-full flex-col justify-center md:w-1/2 md:pl-20">
            <div className="flex flex-col gap-5 text-center md:text-left">
              <div>
                <span className="font-heading text-sm font-bold uppercase tracking-widest text-white">
                  {slide.badgeText || 'Best price:'}{' '}
                  <span className="text-primary">
                    {!slide.badgeText && formatCurrency(product.basePrice.amount)}
                  </span>
                </span>
              </div>

              <div className="font-heading leading-tight text-white">
                <span className="block text-4xl font-light uppercase md:text-5xl">
                  {slide.overrideTitle ? slide.overrideTitle.split(' ')[0] : 'Featured'}
                </span>
                <span className="block text-5xl font-extrabold uppercase tracking-tight md:text-6xl">
                  {slide.overrideTitle || product.name}
                </span>
              </div>

              {(slide.overrideDescription || product.description) && (
                <p className="mx-auto max-w-md text-sm leading-relaxed text-dana-on-dark md:mx-0">
                  {(slide.overrideDescription || product.description || '').substring(0, 200)}
                </p>
              )}

              <div className="mt-4 flex flex-row justify-center gap-4 md:justify-start">
                <Link
                  href={`/product/${product.slug}`}
                  className="group inline-flex h-12 items-center gap-2 rounded-full bg-dana-gray px-8 text-sm font-semibold uppercase tracking-wide text-white transition-colors hover:bg-primary hover:text-foreground"
                >
                  <span>View Details</span>
                </Link>

                <Link
                  href={`/product/${product.slug}`}
                  className="group inline-flex h-12 items-center gap-2 rounded-full border-2 border-white/60 px-8 text-sm font-semibold uppercase tracking-wide text-white transition-colors hover:border-primary hover:text-primary"
                >
                  <FaCartPlus className="text-lg" />
                  <span>Buy Now</span>
                </Link>
              </div>
            </div>
          </div>

          <div className="relative z-10 mt-8 flex w-full justify-center md:mt-0 md:w-1/2 md:p-5">
            {product.images[0]?.url && (
              <HeroImage key={product.id}>
                <Image
                  src={product.images[0].url}
                  alt={product.images[0].altText || product.name}
                  width={500}
                  height={500}
                  className="object-contain"
                  priority={activeIndex === 0}
                />
              </HeroImage>
            )}
          </div>
        </div>

        {slides.length > 1 && (
          <div className="absolute bottom-8 left-0 flex w-full justify-center gap-3">
            <div className="flex gap-2" role="tablist" aria-label="Hero slides">
              {slides.map((item, index) => (
                <button
                  key={item.product.id}
                  type="button"
                  role="tab"
                  aria-selected={index === activeIndex}
                  aria-label={`Slide ${index + 1}: ${item.product.name}`}
                  onClick={() => select(index)}
                  className={`h-3 w-3 rounded-full transition-colors ${
                    index === activeIndex
                      ? 'bg-primary ring-2 ring-primary ring-offset-2 ring-offset-[#141414]'
                      : 'bg-white/30 hover:bg-primary'
                  }`}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}

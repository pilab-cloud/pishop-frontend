'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useRef } from 'react'
import { FaShoppingCart } from 'react-icons/fa'
import { track } from '@/lib/analytics'
import { useConsentStore } from '@/lib/consent'
import type { Media } from '@/payload-types'
import { getMediaUrl } from '@/utilities/getMediaUrl'

export type PromoBannerTile = {
  image: string | Media
  heading: string
  subheading?: string | null
  priceText?: string | null
  ctaText?: string | null
  link?: string | null
}

export type PromoBannersSectionProps = {
  banners?: PromoBannerTile[] | null
}

export const PromoBannersSection = ({ banners }: PromoBannersSectionProps) => {
  const analytics = useConsentStore((s) => s.choice?.analytics === true)
  const trackedRef = useRef(false)

  useEffect(() => {
    if (!analytics) {
      trackedRef.current = false
      return
    }
    if (!banners || banners.length === 0 || trackedRef.current) return
    trackedRef.current = true
    banners.forEach((banner, index) => {
      track({
        name: 'view_promotion',
        params: {
          promotion_id: `promo-banner-${index + 1}`,
          promotion_name: banner.heading,
          creative_slot: `promo_banner_${index + 1}`,
        },
      })
    })
  }, [analytics, banners])

  if (!banners || banners.length === 0) return null

  return (
    <section className="w-full bg-white py-12">
      <div className="mx-auto max-w-[1280px] px-5">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {banners.map((banner, index) => {
            const media = typeof banner.image === 'string' ? null : banner.image
            const imageUrl = getMediaUrl(media?.url)
            const href = banner.link || '#'

            return (
              <Link
                key={index}
                href={href}
                onClick={() =>
                  track({
                    name: 'select_promotion',
                    params: {
                      promotion_id: `promo-banner-${index + 1}`,
                      promotion_name: banner.heading,
                      creative_slot: `promo_banner_${index + 1}`,
                    },
                  })
                }
                className="group relative flex min-h-48 items-center overflow-hidden bg-muted transition-shadow hover:shadow-popover"
              >
                {/* Product image — right-aligned */}
                <div className="absolute right-0 top-0 h-full w-1/2">
                  {imageUrl ? (
                    <Image
                      src={imageUrl}
                      alt={media?.alt || banner.heading}
                      fill
                      className="object-contain p-2 transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-muted">
                      <FaShoppingCart className="text-muted-foreground" size={24} />
                    </div>
                  )}
                </div>

                {/* Gradient overlay + text — left side */}
                <div className="relative z-10 flex h-full w-full flex-col justify-center gap-1 bg-gradient-to-r from-white/95 via-white/80 to-transparent p-6">
                  <div className="flex max-w-[62%] flex-col gap-1">
                    {banner.subheading && (
                      <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                        {banner.subheading}
                      </p>
                    )}
                    <h3 className="line-clamp-2 font-heading text-base font-bold uppercase leading-tight text-foreground sm:text-lg">
                      {banner.heading}
                    </h3>
                    {banner.priceText && (
                      <p className="text-sm font-bold text-foreground">{banner.priceText}</p>
                    )}
                    {banner.ctaText && (
                      <span className="mt-3 inline-flex w-fit items-center gap-1.5 rounded-full bg-cta px-5 py-2 text-xs font-semibold uppercase tracking-wide text-cta-foreground transition-colors group-hover:bg-cta-hover">
                        <span>{banner.ctaText}</span>
                        <FaShoppingCart className="text-[10px]" />
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            )
          })}
        </div>
      </div>
    </section>
  )
}

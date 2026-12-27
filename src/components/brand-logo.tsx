'use client'

import { useState } from 'react'
import Image from 'next/image'
import type { Media } from '@/payload-types'
import { cn } from '@/lib/utils'

interface BrandLogoProps {
  logo?: Media | null
  size?: 'sm' | 'md' | 'lg'
  className?: string
  priority?: boolean
}

const SIZE_CONFIG = {
  sm: {
    badge: 'size-7',
    wordmark: 'text-base',
    tagline: 'hidden',
    imgWidth: 112,
    imgHeight: 32,
    imgClass: 'h-8 w-auto object-contain',
  },
  md: {
    badge: 'size-8',
    wordmark: 'text-xl',
    tagline: 'hidden',
    imgWidth: 136,
    imgHeight: 36,
    imgClass: 'h-9 w-auto object-contain',
  },
  lg: {
    badge: 'size-10',
    wordmark: 'text-2xl',
    tagline: 'block',
    imgWidth: 168,
    imgHeight: 44,
    imgClass: 'h-11 w-auto object-contain',
  },
} as const

/**
 * Returns true if the Payload CMS logo is a known seeded placeholder
 * (e.g. the headphone product photo 1.jpg / 1-1.jpg from seed-home.ts).
 */
function isPlaceholderLogo(logo?: Media | null): boolean {
  if (!logo?.url) return true
  const alt = (logo.alt || '').toLowerCase()
  const url = logo.url.toLowerCase()
  const filename = (logo.filename || '').toLowerCase()

  if (alt.includes('placeholder') || alt.includes('[seed-home]')) return true
  if (/\/1(-\d+)?\.jpe?g(\?|$)/.test(url) || /^1(-\d+)?\.jpe?g$/.test(filename)) return true
  if (url.includes('headphone') || filename.includes('headphone')) return true
  return false
}

export function PiShopWordmark({
  size = 'md',
  className,
}: {
  size?: 'sm' | 'md' | 'lg'
  className?: string
}) {
  const cfg = SIZE_CONFIG[size]

  return (
    <span className={cn('inline-flex items-center gap-2 select-none', className)}>
      <span
        className={cn(
          'inline-flex shrink-0 items-center justify-center bg-primary text-primary-foreground',
          cfg.badge,
        )}
        aria-hidden="true"
      >
        <svg viewBox="0 0 32 32" className="size-[72%] fill-current" focusable="false">
          <path d="M5 9.5C5 8.12 6.12 7 7.5 7H25.5C26.33 7 27 7.67 27 8.5V9.5C27 10.88 25.88 12 24.5 12H22V22.5C22 23.33 22.67 24 23.5 24H24.5V26.5H22C19.51 26.5 17.5 24.49 17.5 22V12H13V25C13 25.83 12.33 26.5 11.5 26.5H9.5C8.67 26.5 8 25.83 8 25V12H6.5C5.67 12 5 11.33 5 10.5V9.5Z" />
        </svg>
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            'font-heading font-extrabold uppercase tracking-wider text-white',
            cfg.wordmark,
          )}
        >
          <span className="text-primary">PI</span>SHOP
        </span>
      </span>
    </span>
  )
}

export function BrandLogo({ logo, size = 'md', className, priority = false }: BrandLogoProps) {
  const [failed, setFailed] = useState(false)
  const cfg = SIZE_CONFIG[size]

  if (failed || isPlaceholderLogo(logo)) {
    return <PiShopWordmark size={size} className={className} />
  }

  return (
    <Image
      src={logo!.url!}
      alt={logo!.alt || 'PiShop'}
      width={cfg.imgWidth}
      height={cfg.imgHeight}
      className={cn(cfg.imgClass, className)}
      priority={priority}
      onError={() => setFailed(true)}
    />
  )
}

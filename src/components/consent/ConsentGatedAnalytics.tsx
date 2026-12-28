'use client'

import Script from 'next/script'
import { usePathname, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import {
  clearPendingEvents,
  flushPendingEvents,
  setUserProperties,
  track,
} from '@/lib/analytics'
import { isAnalyticsDebugEnabled } from '@/lib/analytics-mappers'
import { useConsentStore } from '@/lib/consent'

function RoutePageViewTracker() {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const { i18n } = useTranslation()
  const analytics = useConsentStore((s) => s.choice?.analytics === true)
  const lastPathRef = useRef<string | null>(null)

  const search = searchParams?.toString() || ''
  const pagePath = search ? `${pathname}?${search}` : pathname
  const locale = i18n.language || 'hu'

  useEffect(() => {
    if (!analytics || !pathname) return
    if (lastPathRef.current === pagePath) return
    lastPathRef.current = pagePath

    const frame = window.requestAnimationFrame(() => {
      setUserProperties({ locale })
      track({
        name: 'page_view',
        params: {
          page_path: pagePath,
          page_location: window.location.href,
          page_title: document.title,
          locale,
        },
      })
    })

    return () => window.cancelAnimationFrame(frame)
  }, [analytics, locale, pagePath, pathname])

  useEffect(() => {
    if (!analytics) {
      lastPathRef.current = null
    }
  }, [analytics])

  return null
}

/**
 * Loads GA4 only after the visitor has accepted analytics (strict opt-in;
 * nothing is fetched from Google before consent). Manages explicit App Router
 * page_view tracking, Consent Mode v2 signals, debug mode, and queued events.
 */
export function ConsentGatedAnalytics({ gaId }: { gaId?: string }) {
  const analytics = useConsentStore((s) => s.choice?.analytics === true)
  const marketing = useConsentStore((s) => s.choice?.marketing === true)

  useEffect(() => {
    if (!gaId || !analytics) {
      clearPendingEvents()
      return
    }
    if (flushPendingEvents()) return

    let attempts = 0
    const timer = window.setInterval(() => {
      attempts += 1
      if (flushPendingEvents() || attempts >= 50) {
        window.clearInterval(timer)
      }
    }, 100)

    return () => window.clearInterval(timer)
  }, [gaId, analytics])

  useEffect(() => {
    if (!gaId || !analytics || typeof window === 'undefined' || typeof window.gtag !== 'function') {
      return
    }
    const adState = marketing ? 'granted' : 'denied'
    window.gtag('consent', 'update', {
      analytics_storage: 'granted',
      ad_storage: adState,
      ad_user_data: adState,
      ad_personalization: adState,
    })
  }, [gaId, analytics, marketing])

  if (!gaId || !analytics) return null

  const debugMode =
    typeof window !== 'undefined'
      ? isAnalyticsDebugEnabled(
          { NEXT_PUBLIC_GA_DEBUG: process.env.NEXT_PUBLIC_GA_DEBUG },
          window.location.search,
        )
      : process.env.NEXT_PUBLIC_GA_DEBUG === 'true'

  const adState = marketing ? 'granted' : 'denied'
  const configOptions = debugMode
    ? `{ send_page_view: false, debug_mode: true }`
    : `{ send_page_view: false }`

  return (
    <>
      <Script id="_next-ga-init" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){window.dataLayer.push(arguments);}
          window.gtag = gtag;
          gtag('consent', 'default', {
            analytics_storage: 'granted',
            ad_storage: '${adState}',
            ad_user_data: '${adState}',
            ad_personalization: '${adState}'
          });
          gtag('js', new Date());
          gtag('config', '${gaId}', ${configOptions});
        `}
      </Script>
      <Script
        id="_next-ga"
        src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
        strategy="afterInteractive"
      />
      <Suspense fallback={null}>
        <RoutePageViewTracker />
      </Suspense>
    </>
  )
}

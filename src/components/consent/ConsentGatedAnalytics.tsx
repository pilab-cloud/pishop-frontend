'use client'

import Script from 'next/script'
import { usePathname, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import {
  clearPendingEvents,
  flushPendingEvents,
  setAnalyticsEnabled,
  setUserProperties,
  track,
} from '@/lib/analytics'
import { isAnalyticsDebugEnabled } from '@/lib/analytics-mappers'
import { useConsentStore } from '@/lib/consent'

function RoutePageViewTracker() {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const { i18n } = useTranslation()
  const lastPathRef = useRef<string | null>(null)

  const search = searchParams?.toString() || ''
  const pagePath = search ? `${pathname}?${search}` : pathname
  const locale = i18n.language || 'hu'

  useEffect(() => {
    if (!pathname) return
    if (lastPathRef.current === pagePath) return

    const timer = window.setTimeout(() => {
      const currentPath = `${window.location.pathname}${window.location.search}`
      if (lastPathRef.current === currentPath) return
      lastPathRef.current = currentPath
      setUserProperties({ locale })
      track({
        name: 'page_view',
        params: {
          page_path: currentPath,
          page_location: window.location.href,
          page_title: document.title,
          locale,
        },
      })
    }, 150)

    return () => window.clearTimeout(timer)
  }, [locale, pagePath, pathname])

  return null
}

/**
 * Loads GA4 with Google Consent Mode v2 (Advanced):
 * - Defaults `analytics_storage`, `ad_storage`, `ad_user_data`, and
 *   `ad_personalization` to `denied` so no cookies are written pre-consent
 *   while allowing cookieless pings & GA4 tag verification.
 * - Immediately upgrades consent via `gtag('consent', 'update', ...)` when the
 *   visitor accepts (or on reload if previously accepted).
 */
export function ConsentGatedAnalytics({ gaId }: { gaId?: string }) {
  const choice = useConsentStore((s) => s.choice)
  const analytics = choice?.analytics === true
  const marketing = choice?.marketing === true

  useEffect(() => {
    setAnalyticsEnabled(Boolean(gaId))
    if (!gaId) {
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
  }, [gaId])

  useEffect(() => {
    if (!gaId || !choice || typeof window === 'undefined' || typeof window.gtag !== 'function') {
      return
    }
    const analyticsState = analytics ? 'granted' : 'denied'
    const adState = marketing ? 'granted' : 'denied'
    window.gtag('consent', 'update', {
      analytics_storage: analyticsState,
      ad_storage: adState,
      ad_user_data: adState,
      ad_personalization: adState,
    })
  }, [gaId, choice, analytics, marketing])

  if (!gaId) return null

  const debugMode =
    typeof window !== 'undefined'
      ? isAnalyticsDebugEnabled(
          { NEXT_PUBLIC_GA_DEBUG: process.env.NEXT_PUBLIC_GA_DEBUG },
          window.location.search,
        )
      : process.env.NEXT_PUBLIC_GA_DEBUG === 'true'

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
          var analyticsStorage = 'denied';
          var adStorage = 'denied';
          try {
            var stored = window.localStorage.getItem('pishop-consent-v1');
            if (stored) {
              var parsed = JSON.parse(stored);
              var c = parsed && parsed.state && parsed.state.choice;
              if (c && c.analytics === true) analyticsStorage = 'granted';
              if (c && c.marketing === true) adStorage = 'granted';
            }
          } catch (e) {}
          gtag('consent', 'default', {
            analytics_storage: analyticsStorage,
            ad_storage: adStorage,
            ad_user_data: adStorage,
            ad_personalization: adStorage,
            wait_for_update: 500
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

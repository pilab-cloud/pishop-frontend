import '@/globals.css'
import { Lato, Montserrat } from 'next/font/google'

const lato = Lato({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '700'],
  display: 'swap',
  variable: '--font-lato',
})

const montserrat = Montserrat({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '600', '700', '800'],
  display: 'swap',
  variable: '--font-montserrat',
})

import { ConditionalToaster } from '@/components/ConditionalToaster'
import { CartProvider } from '@/components/cart/CartProvider' // New import
import { AppErrorBoundary, SectionErrorBoundary } from '@/components/error-boundary'
import { HeaderSection } from '@/components/header-section'
import { PageFooter } from '@/components/page-footer'
import { ConsentBanner } from '@/components/consent/ConsentBanner'
import { ConsentGatedAnalytics } from '@/components/consent/ConsentGatedAnalytics'
import clsx from 'clsx'
import { Metadata, Viewport } from 'next'
import { Providers } from './providers'
import { I18nProvider } from '@/i18n/I18nProvider'
import { defaultLocale } from '@/i18n/config'
import { WebMcpProvider } from '@/components/agent/WebMcpProvider'
import { getSiteBaseUrl, storeConfig } from '@/config/store.config'
import { resolveGaId } from '@/lib/analytics-config'
import { resolveBingSiteVerification } from '@/lib/bing-config'

export function generateMetadata(): Metadata {
  const bingVerification = resolveBingSiteVerification()

  return {
    metadataBase: new URL(getSiteBaseUrl()),
    title: {
      default: `${storeConfig.name} - 2nd hand tech marketplace | Buy and sell second hand tech products`,
      template: `%s | ${storeConfig.name} - 2nd hand tech marketplace`,
    },
    description: `${storeConfig.name} is a 2nd hand tech marketplace where you can buy and sell second hand tech stuffs.`,
    icons: {
      icon: '/favicon.ico',
      apple: '/apple-touch-icon.png',
      other: {
        rel: 'icon',
        url: '/favicon.ico',
      },
    },
    category: 'technology',
    robots: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
    ...(bingVerification
      ? {
          verification: {
            other: {
              'msvalidate.01': [bingVerification],
            },
          },
        }
      : {}),
  }
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: 'white' },
    { media: '(prefers-color-scheme: dark)', color: 'black' },
  ],
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = defaultLocale
  const gaId = resolveGaId()
  return (
    <html
      suppressHydrationWarning
      lang={locale}
      className={`${lato.variable} ${montserrat.variable}`}
    >
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className={clsx('bg-background font-sans antialiased')}>
        <I18nProvider locale={locale}>
          <ConsentGatedAnalytics gaId={gaId} />
          <WebMcpProvider locale={locale} />
          <AppErrorBoundary>
            <Providers themeProps={{ forcedTheme: 'light' }}>
              <CartProvider>
                {/* New CartProvider wrapper */}
                <div className="relative flex flex-col min-h-screen">
                  <SectionErrorBoundary>
                    <HeaderSection />
                  </SectionErrorBoundary>
                  {/* <SectionErrorBoundary>
                  <MegaMenuSection />
                </SectionErrorBoundary> */}
                  <main>
                    <SectionErrorBoundary>{children}</SectionErrorBoundary>
                  </main>
                  <SectionErrorBoundary>
                    <PageFooter />
                  </SectionErrorBoundary>
                </div>
                <ConditionalToaster />
              </CartProvider>
            </Providers>
          </AppErrorBoundary>
          <ConsentBanner />
        </I18nProvider>
      </body>
    </html>
  )
}

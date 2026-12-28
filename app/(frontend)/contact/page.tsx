import type { Metadata } from 'next'
import { Suspense } from 'react'
import { getSiteBaseUrl, storeConfig } from '@/config/store.config'
import { getT } from '@/i18n/server'
import { safeJsonLd } from '@/lib/product-seo'
import type { Footer } from '@/payload-types'
import { getCachedGlobal } from '@/utilities/getGlobals'
import { ContactContent } from './ContactContent'
import { ContactLoading } from './ContactLoading'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT('contact')
  const title = t('metaTitle', { name: storeConfig.name })
  const description = t('metaDescription', { name: storeConfig.name })

  return {
    title,
    description,
    alternates: {
      canonical: '/contact',
    },
    openGraph: {
      title,
      description,
      url: '/contact',
      siteName: storeConfig.name,
      type: 'website',
    },
  }
}

export default async function ContactPage() {
  const baseUrl = getSiteBaseUrl()
  const footer = (await getCachedGlobal('footer', 1)().catch(() => null)) as Footer | null
  const contact = footer?.contactInformation
  const email = contact?.contactEmail || 'shop@pilab.hu'
  const phone = contact?.contactPhone || '+36 70 171 2997'
  const address = contact?.contactAddress || 'HU 1067 Budapest, Bajza u. 1'

  const contactPageJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ContactPage',
    name: `${storeConfig.name} Contact`,
    url: `${baseUrl}/contact`,
    mainEntity: {
      '@type': 'Organization',
      name: storeConfig.name,
      legalName: storeConfig.companyName,
      url: `${baseUrl}/`,
      email,
      telephone: phone,
      address: {
        '@type': 'PostalAddress',
        streetAddress: address,
        addressCountry: storeConfig.merchant.country,
      },
      contactPoint: {
        '@type': 'ContactPoint',
        contactType: 'customer support',
        email,
        telephone: phone,
        availableLanguage: ['Hungarian', 'English'],
      },
    },
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(contactPageJsonLd) }}
      />
      <Suspense fallback={<ContactLoading />}>
        <ContactContent />
      </Suspense>
    </>
  )
}

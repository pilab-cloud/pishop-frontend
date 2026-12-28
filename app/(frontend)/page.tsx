import { RenderBlocks } from '@/blocks/RenderBlocks'
import { LivePreviewListener } from '@/components/LivePreviewListener'
import { getSiteBaseUrl, storeConfig } from '@/config/store.config'
import { safeJsonLd } from '@/lib/product-seo'
import type { Page } from '@/payload-types'
import config from '@payload-config'
import { Metadata } from 'next'
import { draftMode } from 'next/headers'
import { unstable_cache } from 'next/cache'
import { getPayload } from 'payload'
import { cache } from 'react'

// Prevent `next build` from attempting a MongoDB connection to prerender the
// CMS-backed homepage in CI environments where MongoDB is unavailable.
export const dynamic = 'force-dynamic'

const getPublishedPageBySlug = unstable_cache(
  async (slug: string): Promise<Page | null> => {
    const payload = await getPayload({ config })
    const page = await payload.find({
      collection: 'pages',
      where: { slug: { equals: slug } },
      limit: 1,
    })

    return page.docs[0] || null
  },
  ['page-by-slug'],
  { revalidate: 300, tags: ['pages'] },
)

const getPageBySlug = cache(async (slug: string, draft: boolean): Promise<Page | null> => {
  // Draft mode must bypass the data cache so the editor sees unsaved changes.
  if (!draft) return getPublishedPageBySlug(slug)

  const payload = await getPayload({ config })
  const page = await payload.find({
    collection: 'pages',
    where: { slug: { equals: slug } },
    limit: 1,
    draft: true,
    overrideAccess: true,
  })

  return page.docs[0] || null
})

export const generateMetadata = async (): Promise<Metadata> => {
  const { isEnabled: draft } = await draftMode()
  const doc = await getPageBySlug('home', draft)
  const title = doc?.meta?.title || `${storeConfig.name} - 2nd hand tech marketplace`
  const description =
    doc?.meta?.description ||
    `${storeConfig.name} is a 2nd hand tech marketplace where you can buy and sell second hand tech products.`

  return {
    title,
    description,
    alternates: {
      canonical: '/',
    },
    openGraph: {
      title,
      description,
      url: '/',
      siteName: storeConfig.name,
      type: 'website',
    },
  }
}

export default async function Home() {
  const { isEnabled: draft } = await draftMode()
  const page = await getPageBySlug('home', draft)
  const baseUrl = getSiteBaseUrl()
  const sameAs = Object.values(storeConfig.socialLinks).filter(Boolean)

  const websiteJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: storeConfig.name,
    url: `${baseUrl}/`,
    potentialAction: {
      '@type': 'SearchAction',
      target: `${baseUrl}/search?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  }

  const organizationJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: storeConfig.name,
    legalName: storeConfig.companyName,
    url: `${baseUrl}/`,
    logo: `${baseUrl}/android-chrome-512x512.png`,
    ...(sameAs.length > 0 ? { sameAs } : {}),
  }

  if (!page) {
    // Fallback if home page is not created in CMS yet
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] py-20 px-4">
        <h1 className="text-3xl font-bold text-foreground mb-4">Homepage Setup Required</h1>
        <p className="text-muted-foreground mb-8 max-w-lg text-center">
          The homepage is now driven by the CMS. Please log in to the admin panel and create a new Page with the slug &quot;home&quot; to configure this view.
        </p>
      </div>
    )
  }

  return (
    <>
      <script
        dangerouslySetInnerHTML={{ __html: safeJsonLd(websiteJsonLd) }}
        type="application/ld+json"
      />
      <script
        dangerouslySetInnerHTML={{ __html: safeJsonLd(organizationJsonLd) }}
        type="application/ld+json"
      />
      <LivePreviewListener />
      <RenderBlocks blocks={page.elements} />
    </>
  )
}

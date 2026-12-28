import { RenderBlocks } from '@/blocks/RenderBlocks'
import { LivePreviewListener } from '@/components/LivePreviewListener'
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

  if (!doc) {
    return {
      title: 'Home',
      description: 'Home page',
    }
  }

  return {
    title: doc.meta?.title || 'Home',
    description: doc.meta?.description || '',
  }
}

export default async function Home() {
  const { isEnabled: draft } = await draftMode()
  const page = await getPageBySlug('home', draft)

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
      <LivePreviewListener />
      <RenderBlocks blocks={page.elements} />
    </>
  )
}

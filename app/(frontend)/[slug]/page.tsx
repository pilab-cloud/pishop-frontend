import { RenderBlocks } from '@/blocks/RenderBlocks'
import { LivePreviewListener } from '@/components/LivePreviewListener'
import { BreadcrumbBar } from '@/components/products/breadcrumb-bar'
import type { Page } from '@/payload-types'
import config from '@payload-config'
import { Metadata } from 'next'
import { unstable_cache } from 'next/cache'
import { draftMode } from 'next/headers'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import { cache } from 'react'

// This is the type of the params object that is passed to the page component.
type PagePropsPromise = Promise<{ slug: string }>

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

/**
 * Get a page by its slug.
 * @param slug - The slug of the page to get.
 * @param draft - Whether draft mode is enabled (preview).
 * @returns The page or null if not found.
 */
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

export const generateMetadata = async ({
  params,
}: {
  params: PagePropsPromise
}): Promise<Metadata> => {
  const { slug } = await params
  const { isEnabled: draft } = await draftMode()

  const doc = await getPageBySlug(slug, draft)

  if (!doc) {
    return { title: 'Page not found' }
  }

  return {
    title: doc.meta?.title || doc.title,
    description: doc.meta?.description,
    alternates: {
      canonical: doc.slug === 'home' ? '/' : `/${doc.slug}`,
    },
    // icons: doc.meta?.image,
  }
}

// This is the default page handler. When no page found by slug, this should display 404
export default async function Page({ params }: { params: PagePropsPromise }) {
  const { slug } = await params
  const { isEnabled: draft } = await draftMode()

  const page = await getPageBySlug(slug, draft)

  if (!page) {
    return notFound()
  }

  return (
    <>
      <BreadcrumbBar
        segments={[
          {
            name: page.title || page.slug || 'Page',
            href: `/${page.slug || ''}`,
          },
        ]}
      />
      <LivePreviewListener />
      <RenderBlocks blocks={page.elements} />
    </>
  )
}

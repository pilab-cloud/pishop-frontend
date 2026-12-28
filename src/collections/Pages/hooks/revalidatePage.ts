import type { CollectionAfterChangeHook, CollectionAfterDeleteHook } from 'payload'

import { revalidatePath, revalidateTag } from 'next/cache'

import { submitToIndexNow } from '@/lib/indexnow'
import type { Page } from '../../../payload-types'

export const revalidatePage: CollectionAfterChangeHook<Page> = ({
  doc,
  previousDoc,
  req: { payload, context },
}) => {
  if (!context.disableRevalidate) {
    const indexNowPaths: string[] = []

    if (doc._status === 'published') {
      const path = doc.slug === 'home' ? '/' : `/${doc.slug}`

      payload.logger.info(`Revalidating page at path: ${path}`)

      revalidatePath(path)
      revalidateTag('pages', 'default')
      revalidateTag('pages-sitemap', 'default')
      indexNowPaths.push(path)
    }

    // If the page was previously published and unpublished or renamed, revalidate the old path
    if (
      previousDoc?._status === 'published' &&
      (doc._status !== 'published' || previousDoc.slug !== doc.slug)
    ) {
      const oldPath = previousDoc.slug === 'home' ? '/' : `/${previousDoc.slug}`

      payload.logger.info(`Revalidating old page at path: ${oldPath}`)

      revalidatePath(oldPath)
      revalidateTag('pages', 'default')
      revalidateTag('pages-sitemap', 'default')
      indexNowPaths.push(oldPath)
    }

    if (indexNowPaths.length > 0) {
      void submitToIndexNow(indexNowPaths)
    }
  }
  return doc
}

export const revalidateDelete: CollectionAfterDeleteHook<Page> = ({ doc, req: { context } }) => {
  if (!context.disableRevalidate) {
    const path = doc?.slug === 'home' ? '/' : `/${doc?.slug}`
    revalidatePath(path)
    revalidateTag('pages', 'default')
    revalidateTag('pages-sitemap', 'default')
    if (doc?.slug) {
      void submitToIndexNow([path])
    }
  }

  return doc
}

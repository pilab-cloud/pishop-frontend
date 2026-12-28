import type { CollectionAfterChangeHook, CollectionAfterDeleteHook } from 'payload'

import { revalidatePath, revalidateTag } from 'next/cache'

import { submitToIndexNow } from '@/lib/indexnow'
import type { Post } from '../../../payload-types'

export const revalidatePost: CollectionAfterChangeHook<Post> = ({
  doc,
  previousDoc,
  req: { payload, context },
}) => {
  if (!context.disableRevalidate) {
    const indexNowPaths: string[] = []

    if (doc._status === 'published') {
      const path = `/blog/${doc.slug}`

      payload.logger.info(`Revalidating post at path: ${path}`)

      revalidatePath(path)
      revalidateTag('posts', 'default')
      revalidateTag('posts-sitemap', 'default')
      indexNowPaths.push(path, '/blog')
    }

    // If the post was previously published and unpublished or renamed, revalidate the old path
    if (
      previousDoc?._status === 'published' &&
      (doc._status !== 'published' || previousDoc.slug !== doc.slug)
    ) {
      const oldPath = `/blog/${previousDoc.slug}`

      payload.logger.info(`Revalidating old post at path: ${oldPath}`)

      revalidatePath(oldPath)
      revalidateTag('posts', 'default')
      revalidateTag('posts-sitemap', 'default')
      indexNowPaths.push(oldPath, '/blog')
    }

    if (indexNowPaths.length > 0) {
      void submitToIndexNow(indexNowPaths)
    }
  }
  return doc
}

export const revalidateDelete: CollectionAfterDeleteHook<Post> = ({ doc, req: { context } }) => {
  if (!context.disableRevalidate) {
    const path = `/blog/${doc?.slug}`

    revalidatePath(path)
    revalidateTag('posts', 'default')
    revalidateTag('posts-sitemap', 'default')
    if (doc?.slug) {
      void submitToIndexNow([path, '/blog'])
    }
  }

  return doc
}

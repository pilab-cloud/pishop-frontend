import type { CollectionSlug, PayloadRequest } from 'payload'

const collectionPrefixMap: Partial<Record<CollectionSlug, string>> = {
  posts: '/blog',
  pages: '',
}

type Props = {
  collection: keyof typeof collectionPrefixMap
  slug: string
  // Kept for backwards compatibility with collection config callbacks.
  req?: PayloadRequest
}

/**
 * Builds the preview URL used by both the "Preview" button and live preview.
 *
 * The preview route authenticates the request against Payload and then enables
 * Next.js draft mode, so no secret needs to be embedded in the URL. Passing a
 * `PREVIEW_SECRET` here only worked on the server; the admin panel evaluates
 * this function in the browser, where server-only env vars are `undefined`.
 */
export const generatePreviewPath = ({ collection, slug }: Props) => {
  const path =
    collection === 'pages' && slug === 'home'
      ? '/'
      : `${collectionPrefixMap[collection] ?? ''}/${slug}`

  const encodedParams = new URLSearchParams({
    slug,
    collection,
    path,
  })

  return `/next/preview?${encodedParams.toString()}`
}

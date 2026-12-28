'use client'

import { track } from '@/lib/analytics'
import { useEffect, useRef } from 'react'

/** Fires GA4 select_content once per content item. */
export function TrackContentView({
  contentType,
  contentId,
}: {
  contentType: string
  contentId: string
}) {
  const trackedRef = useRef<string | null>(null)
  const key = `${contentType}:${contentId}`

  useEffect(() => {
    if (trackedRef.current === key) return
    trackedRef.current = key

    track({
      name: 'select_content',
      params: { content_type: contentType, content_id: contentId },
    })
  }, [contentId, contentType, key])

  return null
}

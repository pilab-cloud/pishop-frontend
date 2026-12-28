'use client'

import { track } from '@/lib/analytics'
import { useConsentStore } from '@/lib/consent'
import { useEffect, useRef } from 'react'

/** Fires GA4 select_content once per content item when analytics consent is active. */
export function TrackContentView({
  contentType,
  contentId,
}: {
  contentType: string
  contentId: string
}) {
  const analytics = useConsentStore((s) => s.choice?.analytics === true)
  const trackedRef = useRef<string | null>(null)
  const key = `${contentType}:${contentId}`

  useEffect(() => {
    if (!analytics) {
      trackedRef.current = null
      return
    }
    if (trackedRef.current === key) return
    trackedRef.current = key

    track({
      name: 'select_content',
      params: { content_type: contentType, content_id: contentId },
    })
  }, [analytics, contentId, contentType, key])

  return null
}

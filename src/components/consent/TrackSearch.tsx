'use client'

import { track } from '@/lib/analytics'
import { useConsentStore } from '@/lib/consent'
import { useEffect, useRef } from 'react'

/** Fires GA4 search event once per search query + result count when analytics consent is active. */
export function TrackSearch({
  searchTerm,
  category,
  resultsCount,
}: {
  searchTerm?: string
  category?: string
  resultsCount: number
}) {
  const analytics = useConsentStore((s) => s.choice?.analytics === true)
  const trackedKeyRef = useRef<string | null>(null)
  const trimmed = searchTerm?.trim() || ''
  const key = `${trimmed}|${category || ''}|${resultsCount}`

  useEffect(() => {
    if (!analytics) {
      trackedKeyRef.current = null
      return
    }
    if (!trimmed) return
    if (trackedKeyRef.current === key) return
    trackedKeyRef.current = key

    track({
      name: 'search',
      params: {
        search_term: trimmed,
        ...(category ? { category } : {}),
        results_count: resultsCount,
      },
    })
  }, [analytics, category, key, resultsCount, trimmed])

  return null
}

'use client'

import { GoogleAnalytics } from '@next/third-parties/google'
import { useConsentStore } from '@/lib/consent'

/** Loads GA only after the visitor has accepted analytics; nothing is fetched before that. */
export function ConsentGatedAnalytics({ gaId }: { gaId?: string }) {
  const analytics = useConsentStore((s) => s.choice?.analytics === true)
  if (!gaId || !analytics) return null
  return <GoogleAnalytics gaId={gaId} />
}

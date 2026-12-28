'use client'

import { Button } from '@/components/ui/button'
import { useConsentStore } from '@/lib/consent'
import Link from 'next/link'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'

export function ConsentBanner() {
  const { t } = useTranslation('consent')
  const hydrated = useConsentStore((s) => s.hydrated)
  const setHydrated = useConsentStore((s) => s.setHydrated)
  const choice = useConsentStore((s) => s.choice)
  const acceptAll = useConsentStore((s) => s.acceptAll)
  const rejectAll = useConsentStore((s) => s.rejectAll)

  useEffect(() => {
    if (!hydrated && useConsentStore.persist.hasHydrated()) {
      setHydrated(true)
    }
  }, [hydrated, setHydrated])

  if (!hydrated || choice) return null

  return (
    <div
      role="dialog"
      aria-label={t('label')}
      className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-white p-4 shadow-popover"
    >
      <div className="container mx-auto flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <p className="text-sm text-muted-foreground">
          {t('message')}{' '}
          <Link href="/privacy" className="underline underline-offset-4">
            {t('privacyPolicy')}
          </Link>
          .
        </p>
        <div className="flex shrink-0 gap-3">
          <Button variant="outline" onClick={rejectAll}>
            {t('reject')}
          </Button>
          <Button onClick={acceptAll}>{t('accept')}</Button>
        </div>
      </div>
    </div>
  )
}

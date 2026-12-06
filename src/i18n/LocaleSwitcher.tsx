'use client'

import { useRouter } from 'next/navigation'
import { useTranslation } from 'react-i18next'
import { isLocale, LOCALE_COOKIE, locales } from './config'

export function LocaleSwitcher({ className }: { className?: string }) {
  const { t, i18n } = useTranslation('common')
  const router = useRouter()

  return (
    <select
      aria-label={t('language')}
      className={className}
      value={i18n.language}
      onChange={(e) => {
        if (!isLocale(e.target.value)) return
        document.cookie = `${LOCALE_COOKIE}=${e.target.value}; path=/; max-age=31536000; samesite=lax`
        router.refresh()
      }}
    >
      {locales.map((l) => (
        <option key={l} value={l}>
          {l.toUpperCase()}
        </option>
      ))}
    </select>
  )
}

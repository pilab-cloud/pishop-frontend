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
        const nextLocale = e.target.value
        document.cookie = `${LOCALE_COOKIE}=${nextLocale}; path=/; max-age=31536000; samesite=lax`
        void i18n.changeLanguage(nextLocale)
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

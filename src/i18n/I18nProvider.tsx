'use client'

import * as React from 'react'
import { I18nextProvider } from 'react-i18next'
import { isLocale, LOCALE_COOKIE, type Locale } from './config'
import { createI18n } from './create-i18n'

function readClientLocale(): Locale | null {
  if (typeof document !== 'undefined') {
    const match = document.cookie
      .split(';')
      .map((part) => part.trim())
      .find((part) => part.startsWith(`${LOCALE_COOKIE}=`))
    if (match) {
      const value = decodeURIComponent(match.slice(LOCALE_COOKIE.length + 1))
      if (isLocale(value)) return value
    }
  }

  if (typeof navigator !== 'undefined') {
    const langs = navigator.languages?.length ? navigator.languages : [navigator.language]
    for (const lang of langs) {
      const tag = lang?.trim().slice(0, 2).toLowerCase()
      if (isLocale(tag)) return tag
    }
  }

  return null
}

export function I18nProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  const instance = React.useMemo(() => createI18n(locale), [locale])

  React.useEffect(() => {
    const handleLanguageChanged = (lng: string) => {
      if (typeof document !== 'undefined') {
        document.documentElement.lang = lng
      }
    }
    instance.on('languageChanged', handleLanguageChanged)

    const preferred = readClientLocale()
    if (preferred && preferred !== instance.language) {
      void instance.changeLanguage(preferred)
    } else if (typeof document !== 'undefined') {
      document.documentElement.lang = instance.language
    }

    return () => {
      instance.off('languageChanged', handleLanguageChanged)
    }
  }, [instance])

  return <I18nextProvider i18n={instance}>{children}</I18nextProvider>
}

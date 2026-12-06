'use client'

import * as React from 'react'
import { I18nextProvider } from 'react-i18next'
import type { Locale } from './config'
import { createI18n } from './create-i18n'

export function I18nProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  const instance = React.useMemo(() => createI18n(locale), [locale])
  return <I18nextProvider i18n={instance}>{children}</I18nextProvider>
}

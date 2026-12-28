import { cache } from 'react'
import { cookies, headers } from 'next/headers'
import {
  defaultLocale,
  defaultNS,
  isLocale,
  LOCALE_COOKIE,
  namespaces,
  type Locale,
} from './config'
import { getServerI18n } from './create-i18n'

/** Cookie first, then Accept-Language, then the default locale. Memoized per request. */
export const getLocale = cache(async (): Promise<Locale> => {
  const fromCookie = (await cookies()).get(LOCALE_COOKIE)?.value
  if (isLocale(fromCookie)) return fromCookie

  const accept = (await headers()).get('accept-language') ?? ''
  for (const part of accept.split(',')) {
    const tag = part.split(';')[0]?.trim().slice(0, 2).toLowerCase()
    if (isLocale(tag)) return tag
  }
  return defaultLocale
})

/** Server-component translator: `const { t } = await getT('common')`. */
export async function getT(ns: (typeof namespaces)[number] = defaultNS) {
  const locale = await getLocale()
  const i18n = getServerI18n(locale)
  return { t: i18n.getFixedT(locale, ns), locale }
}

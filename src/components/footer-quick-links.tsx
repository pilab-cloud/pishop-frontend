'use client'

import Link from 'next/link'
import { useTranslation } from 'react-i18next'
import { useConsentStore } from '@/lib/consent'
import { FancyTitle } from './fancy-title'

export const FooterQuickLinks = () => {
  const { t } = useTranslation('layout')
  const links = [
    { label: t('footer.home'), url: '/' },
    { label: t('footer.about'), url: '/about' },
    { label: t('footer.blog'), url: '/blog' },
    { label: t('footer.services'), url: '/about' },
    { label: t('footer.contact'), url: '/contact' },
  ]

  return (
    <div className="flex flex-col gap-8 [&_a]:text-dana-on-dark [&_a]:transition-colors [&_a:hover]:text-primary md:flex-row md:gap-16">
      <div>
        <h3 className="font-bold font-heading text-lg md:text-xl mb-5 uppercase">
          <FancyTitle label={t('footer.quickLinks')} />
        </h3>
        <div
          className="w-full space-x-20 flex flex-row justify-between 
        md:justify-normal"
        >
          <ul className="list list-outside space-y-3 text-sm md:text-base">
            {links.map((link) => (
              <li className="list-item" key={`${link.url}-${link.label}`}>
                <Link href={link.url} className="hover:text-primary">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div>
        <h3 className="font-bold font-heading text-lg md:text-xl mb-5 uppercase">
          <FancyTitle label={t('footer.customerCare')} />
        </h3>
        <div className="flex flex-row space-x-12">
          <ul className="list list-outside space-y-3 text-sm md:text-base">
            <li className="list-item">
              <Link href="/account">{t('footer.account')}</Link>
            </li>
            <li className="list-item">
              <Link href="/order-tracking">{t('footer.orderTracking')}</Link>
            </li>
            <li className="list-item">
              <Link href="/wishlist">{t('footer.wishlist')}</Link>
            </li>
            <li className="list-item">
              <Link href="/contact">{t('footer.returns')}</Link>
            </li>
            <li className="list-item">
              <Link href="/docs">{t('footer.faqs')}</Link>
            </li>
            <li className="list-item">
              <Link href="/docs">{t('footer.support')}</Link>
            </li>
            <li className="list-item">
              <button
                type="button"
                onClick={() => useConsentStore.getState().reset()}
                className="text-left text-dana-on-dark transition-colors hover:text-primary"
              >
                {t('footer.cookiePreferences')}
              </button>
            </li>
          </ul>
        </div>
      </div>
    </div>
  )
}

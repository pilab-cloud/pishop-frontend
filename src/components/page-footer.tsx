import { Footer, Media } from '@/payload-types'
import { getCachedGlobal } from '@/utilities/getGlobals'
import Image from 'next/image'
import Link from 'next/link'
import { FC } from 'react'
import { getT } from '@/i18n/server'
import {
  FaFacebook,
  FaInstagram,
  FaLinkedin,
  FaLocationArrow,
  FaMailBulk,
  FaPhoneAlt,
} from 'react-icons/fa'
import { SiX } from 'react-icons/si'
import { FancyTitle } from './fancy-title'
import { LocaleSwitcher } from '@/i18n/LocaleSwitcher'
import { SubscribeForm } from './ui/subscribe-form'

type NavItem = {
  link: {
    type?: ('reference' | 'custom') | null
    newTab?: boolean | null
    reference?: {
      relationTo: 'pages' | 'posts'
      value: { slug: string }
    } | null
    url?: string | null
    label: string
  }
  id?: string
}

type QuckLinksProps = {
  navItems?: { link: { label: string } }[]
}

const QuckLinks = async ({ navItems }: QuckLinksProps) => {
  const { t } = await getT('layout')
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
          </ul>
        </div>
      </div>
    </div>
  )
}

const FooterContactSection = ({
  contactEmail,
  contactPhone,
  contactAddress,
  logo,
}: {
  contactEmail: string
  contactPhone: string
  contactAddress: string
  logo?: Media | null
}) => {
  return (
    <div className="flex flex-col gap-4">
      <div className="relative">
        {logo?.url && (
          <Image
            alt="PiShop Logo"
            title="PiShop Logo"
            src={logo.url}
            width={180}
            height={100}
            className="mb-8"
          />
        )}
        <FancyTitle label="PiShop" /> is the <i>fastest</i> e-commerce engine in the market! When
        you are looking for the best e-commerce solution, you can count on us! We have a{' '}
        <strong>
          REST <FancyTitle label="API" />{' '}
        </strong>
        for you! You can use it to create your own e-commerce platform!
      </div>
      <div className="text-sm md:text-md flex flex-col gap-2">
        <div className="flex flex-row gap-2">
          <FaLocationArrow fontSize={16} className="my-auto text-primary" />
          {contactAddress}
        </div>
        <div className="flex flex-row gap-2">
          <FaPhoneAlt fontSize={16} className="my-auto text-primary" />
          {contactPhone}
        </div>

        <div className="flex flex-row gap-2">
          <FaMailBulk fontSize={16} className="my-auto text-primary" />
          {contactEmail}
        </div>
      </div>
    </div>
  )
}

const CopyrightSection = ({ copyright }: { copyright: string }) => {
  return (
    <div className="w-full bg-dana-dark text-dana-on-dark">
      <div
        className="mx-auto
        px-0 py-5
        md:px-12 md:py-5 max-w-[1280px]"
      >
        <div
          className="
          flex flex-col 
          md:flex-row gap-5 md:gap-16"
        >
          <div className="my-auto text-center md:text-left text-sm font-medium">{copyright}</div>
          <LocaleSwitcher className="my-auto w-fit bg-transparent text-sm" />
          <div className="my-auto flex flex-row justify-center sm:justify-start gap-4 text-2xl">
            <Link href="/" className="hover:text-primary">
              <SiX />
            </Link>
            <Link href="/" className="hover:text-primary">
              <FaLinkedin />
            </Link>
            <Link href="/" className="hover:text-primary">
              <FaInstagram />
            </Link>
            <Link href="/" className="hover:text-primary">
              <FaFacebook />
            </Link>
          </div>
          <div className="flex-1 flex flex-row justify-end">
            <Image
              src="/images/credit-card-logos-2.webp"
              alt="Accepted cards"
              title="Accepted cards"
              width={200}
              height={40}
            />
          </div>
        </div>
      </div>
    </div>
  )
}

export const PageFooter = async () => {
  const footerData: Footer = await getCachedGlobal('footer', 1)()

  const navItems = (footerData?.navItems as NavItem[]) || []

  return (
    <footer className="w-full bg-dana-dark text-dana-on-dark">
      <SubscribeForm />

      <div>
        <div className="mx-auto px-5 my-5 md:px-12 md:my-12 w-full max-w-[1280px]">
          <div className="flex flex-col gap-16 md:flex-row">
            <div className="flex-1 ">
              <FooterContactSection
                contactEmail={footerData?.contactInformation?.contactEmail || ''}
                contactPhone={footerData?.contactInformation?.contactPhone || ''}
                contactAddress={footerData?.contactInformation?.contactAddress || ''}
                logo={footerData?.logo as unknown as Media}
              />
            </div>
            <div>
              <QuckLinks navItems={navItems} />
            </div>
          </div>
        </div>
      </div>
      <CopyrightSection copyright={footerData?.copy || ''} />
    </footer>
  )
}

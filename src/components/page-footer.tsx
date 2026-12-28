import { Footer, Media } from '@/payload-types'
import { getCachedGlobal } from '@/utilities/getGlobals'
import Image from 'next/image'
import Link from 'next/link'
import {
  FaFacebook,
  FaInstagram,
  FaLinkedin,
  FaLocationArrow,
  FaMailBulk,
  FaPhoneAlt,
} from 'react-icons/fa'
import { SiX } from 'react-icons/si'
import { BrandLogo } from './brand-logo'
import { FancyTitle } from './fancy-title'
import { FooterQuickLinks } from './footer-quick-links'
import { LocaleSwitcher } from '@/i18n/LocaleSwitcher'
import { SubscribeForm } from './ui/subscribe-form'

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
        <Link href="/" className="mb-5 inline-flex" aria-label="PiShop">
          <BrandLogo logo={logo} size="lg" />
        </Link>
        <div>
          <FancyTitle label="PiShop" /> is the <i>fastest</i> e-commerce engine in the market! When
          you are looking for the best e-commerce solution, you can count on us! We have a{' '}
          <strong>
            REST <FancyTitle label="API" />{' '}
          </strong>
          for you! You can use it to create your own e-commerce platform!
        </div>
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
      <div className="mx-auto max-w-[1280px] px-5 py-6 md:px-12">
        <div className="flex flex-col items-center gap-5 md:flex-row md:justify-between md:gap-8">
          <div className="my-auto text-center text-sm font-medium md:text-left">{copyright}</div>
          <LocaleSwitcher className="my-auto w-fit bg-transparent text-sm" />
          <div className="my-auto flex flex-row justify-center gap-4 text-2xl sm:justify-start">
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
          <div className="flex flex-row justify-center md:justify-end">
            <Image
              src="/images/credit-card-logos-2.webp"
              alt="Accepted cards"
              title="Accepted cards"
              width={200}
              height={40}
              className="h-auto w-48 object-contain"
            />
          </div>
        </div>
      </div>
    </div>
  )
}

export const PageFooter = async () => {
  const footerData: Footer = await getCachedGlobal('footer', 1)()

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
              <FooterQuickLinks />
            </div>
          </div>
        </div>
      </div>
      <CopyrightSection copyright={footerData?.copy || ''} />
    </footer>
  )
}

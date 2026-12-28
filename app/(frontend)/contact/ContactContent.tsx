import Link from 'next/link'
import {
  ArrowRight,
  Building2,
  Clock,
  HelpCircle,
  Laptop,
  Mail,
  MapPin,
  Package,
  Phone,
  ShieldCheck,
} from 'lucide-react'
import { FaFacebook, FaInstagram, FaLinkedin, FaXTwitter } from 'react-icons/fa6'
import { BreadcrumbBar } from '@/components/products/breadcrumb-bar'
import { FancyTitle } from '@/components/fancy-title'
import { SectionDecor } from '@/components/ui/section-decor'
import { storeConfig } from '@/config/store.config'
import { getT } from '@/i18n/server'
import type { Footer } from '@/payload-types'
import { getCachedGlobal } from '@/utilities/getGlobals'
import { ContactForm } from './contact-form'

export async function ContactContent() {
  const [{ t }, footer] = await Promise.all([
    getT('contact'),
    getCachedGlobal('footer', 1)().catch(() => null) as Promise<Footer | null>,
  ])

  const info = footer?.contactInformation
  const email = info?.contactEmail || 'shop@pilab.hu'
  const phone = info?.contactPhone || '+36 70 171 2997'
  const address = info?.contactAddress || 'HU 1067 Budapest, Bajza u. 1'
  const telHref = `tel:${phone.replace(/[^\d+]/g, '')}`

  const socialItems = [
    { key: 'facebook', label: 'Facebook', href: storeConfig.socialLinks.facebook, Icon: FaFacebook },
    { key: 'instagram', label: 'Instagram', href: storeConfig.socialLinks.instagram, Icon: FaInstagram },
    { key: 'linkedin', label: 'LinkedIn', href: storeConfig.socialLinks.linkedin, Icon: FaLinkedin },
    { key: 'x', label: 'X', href: storeConfig.socialLinks.x, Icon: FaXTwitter },
  ].filter((item) => Boolean(item.href))

  return (
    <div className="w-full bg-dana-light-gray">
      <BreadcrumbBar
        segments={[
          {
            name: t('breadcrumb'),
            href: '/contact',
          },
        ]}
      />

      {/* Editorial dark hero band */}
      <section className="w-full bg-dana-darker text-white">
        <div className="mx-auto max-w-[1280px] px-5 py-10 sm:py-14">
          <p className="font-heading text-xs font-bold uppercase tracking-widest text-primary">
            {t('heroKicker')}
          </p>
          <h1 className="mt-2 font-heading text-3xl font-extrabold uppercase tracking-tight sm:text-4xl">
            {t('heroTitle')}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-dana-on-dark sm:text-base">
            {t('heroSubtitle')}
          </p>

          <div className="mt-6 flex flex-wrap gap-3 text-xs font-semibold text-dana-on-dark">
            <span className="inline-flex items-center gap-2 border border-white/15 bg-dana-dark px-3.5 py-2">
              <Clock className="size-4 text-primary" aria-hidden="true" />
              {t('badges.responseTime')}
            </span>
            <span className="inline-flex items-center gap-2 border border-white/15 bg-dana-dark px-3.5 py-2">
              <ShieldCheck className="size-4 text-primary" aria-hidden="true" />
              {t('badges.warrantySupport')}
            </span>
            <span className="inline-flex items-center gap-2 border border-white/15 bg-dana-dark px-3.5 py-2">
              <Building2 className="size-4 text-primary" aria-hidden="true" />
              {t('badges.b2bQuotes')}
            </span>
          </div>
        </div>
      </section>

      {/* Main 12-col content grid */}
      <div className="mx-auto max-w-[1280px] px-5 py-10 sm:py-14">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: Contact Form */}
          <div className="border border-border bg-white p-6 sm:p-8 lg:col-span-7">
            <h2 className="flex items-center font-heading text-2xl font-bold uppercase">
              <SectionDecor />
              <FancyTitle label={t('form.heading')} />
            </h2>
            <p className="mb-7 mt-2 text-sm text-muted-foreground">{t('form.subtitle')}</p>
            <ContactForm />
          </div>

          {/* Right: Direct contact info + Self-service links + Socials */}
          <div className="flex flex-col gap-6 lg:col-span-5">
            {/* Direct Contact Details */}
            <div className="border border-border bg-white p-6 sm:p-7">
              <h2 className="flex items-center font-heading text-xl font-bold uppercase">
                <SectionDecor />
                <FancyTitle label={t('info.heading')} />
              </h2>

              <ul className="mt-6 flex flex-col divide-y divide-border text-sm">
                <li className="flex items-start gap-3.5 pb-4">
                  <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center bg-muted text-foreground">
                    <Mail className="size-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      {t('info.emailLabel')}
                    </p>
                    <a
                      href={`mailto:${email}`}
                      className="mt-0.5 block truncate font-semibold text-foreground transition-colors hover:text-primary"
                    >
                      {email}
                    </a>
                  </div>
                </li>

                <li className="flex items-start gap-3.5 py-4">
                  <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center bg-muted text-foreground">
                    <Phone className="size-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      {t('info.phoneLabel')}
                    </p>
                    <a
                      href={telHref}
                      className="mt-0.5 block font-semibold text-foreground transition-colors hover:text-primary"
                    >
                      {phone}
                    </a>
                  </div>
                </li>

                <li className="flex items-start gap-3.5 py-4">
                  <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center bg-muted text-foreground">
                    <MapPin className="size-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      {t('info.addressLabel')}
                    </p>
                    <p className="mt-0.5 font-semibold text-foreground">{address}</p>
                  </div>
                </li>

                <li className="flex items-start gap-3.5 py-4">
                  <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center bg-muted text-foreground">
                    <Clock className="size-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      {t('info.hoursLabel')}
                    </p>
                    <p className="mt-0.5 font-semibold text-foreground">{t('info.hoursValue')}</p>
                  </div>
                </li>

                <li className="flex items-start gap-3.5 pt-4">
                  <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center bg-muted text-foreground">
                    <Building2 className="size-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      {t('info.companyLabel')}
                    </p>
                    <p className="mt-0.5 font-semibold text-foreground">{storeConfig.companyName}</p>
                  </div>
                </li>
              </ul>
            </div>

            {/* Quick Self-Service Links */}
            <div className="border border-border bg-white p-6 sm:p-7">
              <h2 className="flex items-center font-heading text-xl font-bold uppercase">
                <SectionDecor />
                <FancyTitle label={t('quickLinks.heading')} />
              </h2>

              <div className="mt-5 flex flex-col gap-3">
                <Link
                  href="/order-tracking"
                  className="group flex items-center justify-between gap-3 border border-border bg-muted/50 p-3.5 transition-colors hover:border-cta"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Package className="size-5 shrink-0 text-foreground" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground">{t('quickLinks.orderTracking')}</p>
                      <p className="truncate text-xs text-muted-foreground">{t('quickLinks.orderTrackingDesc')}</p>
                    </div>
                  </div>
                  <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" aria-hidden="true" />
                </Link>

                <Link
                  href="/docs"
                  className="group flex items-center justify-between gap-3 border border-border bg-muted/50 p-3.5 transition-colors hover:border-cta"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <HelpCircle className="size-5 shrink-0 text-foreground" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground">{t('quickLinks.faq')}</p>
                      <p className="truncate text-xs text-muted-foreground">{t('quickLinks.faqDesc')}</p>
                    </div>
                  </div>
                  <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" aria-hidden="true" />
                </Link>

                <Link
                  href="/collections/laptops"
                  className="group flex items-center justify-between gap-3 border border-border bg-muted/50 p-3.5 transition-colors hover:border-cta"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Laptop className="size-5 shrink-0 text-foreground" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground">{t('quickLinks.browseLaptops')}</p>
                      <p className="truncate text-xs text-muted-foreground">{t('quickLinks.browseLaptopsDesc')}</p>
                    </div>
                  </div>
                  <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" aria-hidden="true" />
                </Link>
              </div>
            </div>

            {/* Social Networks (only rendered when configured) */}
            {socialItems.length > 0 && (
              <div className="border border-border bg-white p-6 sm:p-7">
                <h2 className="flex items-center font-heading text-xl font-bold uppercase">
                  <SectionDecor />
                  <FancyTitle label={t('social.heading')} />
                </h2>
                <div className="mt-5 flex flex-wrap gap-3">
                  {socialItems.map(({ key, label, href, Icon }) => (
                    <a
                      key={key}
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={label}
                      className="inline-flex items-center gap-2 border border-border bg-muted px-4 py-2 text-xs font-semibold uppercase tracking-wide text-foreground transition-colors hover:border-cta hover:bg-cta hover:text-cta-foreground"
                    >
                      <Icon className="size-4" aria-hidden="true" />
                      <span>{label}</span>
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

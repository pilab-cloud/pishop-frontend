import { CheckCircle2, RotateCcw, ShieldCheck, Truck } from 'lucide-react'
import { storeConfig } from '@/config/store.config'
import { getT } from '@/i18n/server'
import { formatCurrency } from '@/lib/formatCurrrency'

export async function HomeTrustStrip() {
  const { t } = await getT('home')
  const threshold = formatCurrency(
    storeConfig.merchant.freeShippingThreshold,
    storeConfig.defaultCurrency,
  )

  const items = [
    {
      Icon: ShieldCheck,
      title: t('trust.warrantyTitle'),
      desc: t('trust.warrantyDesc'),
    },
    {
      Icon: CheckCircle2,
      title: t('trust.testedTitle'),
      desc: t('trust.testedDesc'),
    },
    {
      Icon: Truck,
      title: t('trust.shippingTitle'),
      desc: t('trust.shippingDesc', { threshold }),
    },
    {
      Icon: RotateCcw,
      title: t('trust.returnsTitle', { days: storeConfig.merchant.returnWindowDays }),
      desc: t('trust.returnsDesc'),
    },
  ]

  return (
    <section className="w-full border-b border-border bg-white">
      <div className="mx-auto max-w-[1280px] px-5 py-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
          {items.map(({ Icon, title, desc }) => (
            <div key={title} className="flex items-start gap-3.5">
              <span className="flex size-10 shrink-0 items-center justify-center bg-dana-darker text-primary">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="font-heading text-xs font-bold uppercase tracking-wide text-foreground">
                  {title}
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

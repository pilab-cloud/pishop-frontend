'use client'

import { FancyTitle } from '@/components/fancy-title'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { Product } from '@/lib/client'
import { formatCurrency } from '@/lib/formatCurrrency'
import type { TFunction } from 'i18next'
import type { FC } from 'react'
import { useTranslation } from 'react-i18next'

const triggerClass =
  'rounded-none bg-transparent px-0 py-2 text-xs font-bold uppercase tracking-wider text-muted-foreground shadow-none ' +
  'border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent ' +
  'data-[state=active]:text-foreground data-[state=active]:shadow-none'

type Spec = { label: string; value: string }

const buildSpecs = (product: Product, t: TFunction): Spec[] => {
  const specs: Spec[] = (product.specifications ?? []).map((s) => ({
    label: s.label,
    value: s.unit ? `${s.value} ${s.unit}` : s.value,
  }))
  specs.push({ label: t('product.sku'), value: product.sku })
  if (product.category) specs.push({ label: t('product.category'), value: product.category.name })
  for (const group of product.options ?? []) {
    if (group.values?.length) specs.push({ label: group.name, value: group.values.join(', ') })
  }
  if (product.inventory?.trackQuantity) {
    specs.push({
      label: t('product.availability'),
      value: t('product.inStockCount', { count: product.inventory.quantity ?? 0 }),
    })
  }
  specs.push({
    label: t('product.price'),
    value: formatCurrency(product.basePrice.amount).trimEnd(),
  })
  if (product.tags?.length) specs.push({ label: t('product.tags'), value: product.tags.join(', ') })
  return specs
}

export const ProductTabs: FC<{ product: Product }> = ({ product }) => {
  const { t } = useTranslation('catalog')
  const specs = buildSpecs(product, t)
  const description = product.description?.replace(/<[^>]*>/g, '').trim()

  return (
    <Tabs defaultValue="overview" className="py-10">
      <TabsList className="h-auto gap-8 rounded-none bg-transparent p-0">
        <TabsTrigger value="overview" className={triggerClass}>
          {t('product.overview')}
        </TabsTrigger>
        <TabsTrigger value="specification" className={triggerClass}>
          {t('product.specification')}
        </TabsTrigger>
        <TabsTrigger value="reviews" className={triggerClass}>
          {t('product.reviews')}
        </TabsTrigger>
      </TabsList>

      <TabsContent value="overview" className="pt-8">
        <h2 className="mb-6 text-2xl font-bold uppercase">{t('product.about')}</h2>
        <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
          {description || product.shortDescription || t('product.noDescription')}
        </p>
      </TabsContent>

      <TabsContent value="specification" className="pt-8">
        <dl className="divide-y divide-border border-y border-border">
          {specs.map((spec) => (
            <div key={spec.label} className="grid grid-cols-3 gap-4 py-5 text-sm">
              <dt className="uppercase text-muted-foreground">{spec.label}</dt>
              <dd className="col-span-2 font-bold uppercase">{spec.value}</dd>
            </div>
          ))}
        </dl>
      </TabsContent>

      <TabsContent value="reviews" className="pt-8">
        <h2 className="mb-2 text-sm font-bold uppercase">{t('product.comments', { count: 0 })}</h2>
        <p className="text-sm text-muted-foreground">{t('product.noReviews')}</p>
      </TabsContent>
    </Tabs>
  )
}

export const SectionTitle: FC<{ label: string }> = ({ label }) => (
  <h2 className="mb-8 flex items-center text-3xl font-bold uppercase">
    <span className="mr-3 h-0.5 w-8 bg-primary" />
    <FancyTitle label={label} />
  </h2>
)

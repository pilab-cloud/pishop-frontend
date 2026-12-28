'use client'

import { FancyTitle } from '@/components/fancy-title'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { track } from '@/lib/analytics'
import type { Product } from '@/lib/client'
import { formatCurrency } from '@/lib/formatCurrrency'
import {
  dedupeTags,
  getFullDescription,
  getShortSummary,
  isPublicSpecKey,
  parseStructuredDescription,
} from '@/lib/product-format'
import { translateSpecLabel, translateSpecValue } from '@/lib/spec-i18n'
import type { TFunction } from 'i18next'
import type { FC } from 'react'
import { useTranslation } from 'react-i18next'

const triggerClass =
  'shrink-0 rounded-none border-b-2 border-transparent bg-transparent px-0 pb-3 pt-2 font-heading text-xs font-bold uppercase tracking-wider text-muted-foreground shadow-none ' +
  'data-[state=active]:border-primary data-[state=active]:bg-transparent ' +
  'data-[state=active]:text-foreground data-[state=active]:shadow-none'

type Spec = { label: string; value: string }

const buildSpecs = (product: Product, t: TFunction): Spec[] => {
  const specs: Spec[] = (product.specifications ?? [])
    .filter((spec) => isPublicSpecKey(spec.key))
    .map((spec) => ({
      label: translateSpecLabel(spec.key, spec.label, t),
      value: translateSpecValue(spec.key, spec.value, spec.unit, t),
    }))
  specs.push({ label: t('product.sku'), value: product.sku })
  if (product.category) specs.push({ label: t('product.category'), value: product.category.name })
  for (const group of product.options ?? []) {
    if (group.values?.length) specs.push({ label: group.name, value: group.values.join(', ') })
  }
  if (product.inventory?.trackQuantity) {
    specs.push({
      label: t('product.availability'),
      value:
        (product.inventory.quantity ?? 0) > 0
          ? t('product.inStockCount', { count: product.inventory.quantity ?? 0 })
          : t('product.outOfStock'),
    })
  }
  specs.push({
    label: t('product.price'),
    value: formatCurrency(product.basePrice.amount, product.basePrice.currencyCode).trimEnd(),
  })
  const uniqueTags = dedupeTags(product.tags)
  if (uniqueTags.length) specs.push({ label: t('product.tags'), value: uniqueTags.join(', ') })
  return specs
}

export const ProductTabs: FC<{ product: Product }> = ({ product }) => {
  const { t } = useTranslation('catalog')
  const specs = buildSpecs(product, t)
  const shortSummary = getShortSummary(product)
  const fullDescription = getFullDescription(product)
  const descriptionBlocks = parseStructuredDescription(fullDescription)
  const showLeadSummary = Boolean(shortSummary && fullDescription && shortSummary !== fullDescription)

  const handleTabChange = (tabName: string) => {
    track({
      name: 'view_product_tab',
      params: {
        item_id: product.id,
        item_name: product.name,
        tab_name: tabName,
      },
    })
  }

  return (
    <Tabs defaultValue="overview" onValueChange={handleTabChange} className="py-8 sm:py-10">
      <TabsList className="flex h-auto w-full justify-start gap-6 overflow-x-auto rounded-none border-b border-border bg-transparent p-0">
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

      <TabsContent value="overview" className="pt-6 sm:pt-8">
        <h2 className="mb-4 font-heading text-lg font-bold uppercase tracking-wide text-foreground sm:text-xl">
          {t('product.about')}
        </h2>

        {showLeadSummary && (
          <p className="mb-5 max-w-3xl text-sm font-bold leading-relaxed text-foreground">
            {shortSummary}
          </p>
        )}

        {descriptionBlocks.length > 0 ? (
          <div className="max-w-3xl space-y-3">
            {descriptionBlocks.map((block, index) => {
              if (block.type === 'heading') {
                return (
                  <h3
                    key={`heading-${index}`}
                    className="pt-2 font-heading text-xs font-bold uppercase tracking-wider text-foreground"
                  >
                    {block.text}
                  </h3>
                )
              }
              if (block.type === 'list') {
                return (
                  <ul
                    key={`list-${index}`}
                    className="grid grid-cols-1 gap-x-8 gap-y-2 sm:grid-cols-2"
                  >
                    {block.items.map((item, itemIdx) => (
                      <li
                        key={`item-${itemIdx}`}
                        className="flex items-start gap-2.5 text-sm leading-relaxed text-muted-foreground"
                      >
                        <span
                          className="mt-2 size-1.5 shrink-0 rounded-full bg-primary"
                          aria-hidden="true"
                        />
                        <span className="min-w-0 break-words">
                          {item.label ? (
                            <>
                              <strong className="font-bold text-foreground">{item.label}:</strong>{' '}
                              {item.text}
                            </>
                          ) : (
                            item.text
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                )
              }
              return (
                <p
                  key={`paragraph-${index}`}
                  className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground"
                >
                  {block.text}
                </p>
              )
            })}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">{t('product.noDescription')}</p>
        )}
      </TabsContent>

      <TabsContent value="specification" className="pt-6 sm:pt-8">
        <dl className="divide-y divide-border border-y border-border">
          {specs.map((spec) => (
            <div
              key={spec.label}
              className="grid grid-cols-1 gap-1 py-3.5 text-sm sm:grid-cols-3 sm:gap-4"
            >
              <dt className="font-heading text-xs font-bold uppercase tracking-wide text-muted-foreground">
                {spec.label}
              </dt>
              <dd className="whitespace-pre-line break-words font-sans text-sm font-bold text-foreground sm:col-span-2">
                {spec.value}
              </dd>
            </div>
          ))}
        </dl>
      </TabsContent>

      <TabsContent value="reviews" className="pt-6 sm:pt-8">
        <h2 className="mb-2 font-heading text-sm font-bold uppercase text-foreground">
          {t('product.comments', { count: 0 })}
        </h2>
        <p className="text-sm text-muted-foreground">{t('product.noReviews')}</p>
      </TabsContent>
    </Tabs>
  )
}

export const SectionTitle: FC<{ label: string }> = ({ label }) => (
  <h2 className="mb-6 flex items-center font-heading text-xl font-bold uppercase text-foreground sm:mb-8 sm:text-2xl">
    <span className="mr-3 h-0.5 w-8 shrink-0 bg-primary" aria-hidden="true" />
    <FancyTitle label={label} className="whitespace-normal" />
  </h2>
)

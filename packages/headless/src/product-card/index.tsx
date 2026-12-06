import { Slot } from '@radix-ui/react-slot'
import * as React from 'react'
import { defaultFormatMoney } from '../format'
import type { HeadlessProduct } from '../types'

const ProductContext = React.createContext<HeadlessProduct | null>(null)

export function useProductCard<P extends HeadlessProduct = HeadlessProduct>(): P {
  const product = React.useContext(ProductContext) as P | null
  if (!product) throw new Error('ProductCard parts must be rendered inside <ProductCard.Root>')
  return product
}

type AsChild = { asChild?: boolean }

function Root<P extends HeadlessProduct>({
  product,
  asChild,
  ...props
}: React.HTMLAttributes<HTMLElement> & AsChild & { product: P }) {
  const Comp = asChild ? Slot : 'article'
  return (
    <ProductContext.Provider value={product}>
      <Comp data-available={product.isActive} {...props} />
    </ProductContext.Provider>
  )
}

/** Renders nothing when the product has no image; children render-prop receives the image. */
function Image({
  children,
}: {
  children: (image: { url: string; alt: string }) => React.ReactNode
}) {
  const product = useProductCard()
  const first = product.images?.[0]
  if (!first) return null
  return <>{children({ url: first.url, alt: first.altText || product.name })}</>
}

function Title({ asChild, ...props }: React.HTMLAttributes<HTMLElement> & AsChild) {
  const product = useProductCard()
  const Comp = asChild ? Slot : 'h3'
  return <Comp {...props}>{props.children ?? product.name}</Comp>
}

function Description({ asChild, ...props }: React.HTMLAttributes<HTMLElement> & AsChild) {
  const product = useProductCard()
  const text = (product.shortDescription || product.description || '').replace(/<[^>]*>/g, '')
  const Comp = asChild ? Slot : 'p'
  if (!text) return null
  return <Comp {...props}>{props.children ?? text}</Comp>
}

function Price({
  asChild,
  currency,
  locale,
  format = defaultFormatMoney,
  ...props
}: React.HTMLAttributes<HTMLElement> &
  AsChild & {
    currency?: string
    locale?: string
    /** Override to plug in a tenant-specific / i18n-aware formatter. */
    format?: (amount: number, currency?: string, locale?: string) => string
  }) {
  const product = useProductCard()
  const Comp = asChild ? Slot : 'span'
  return (
    <Comp {...props}>
      {props.children ??
        format(
          product.basePrice?.amount ?? 0,
          currency ?? product.basePrice?.currencyCode,
          locale,
        ).trimEnd()}
    </Comp>
  )
}

export const ProductCard = { Root, Image, Title, Description, Price }

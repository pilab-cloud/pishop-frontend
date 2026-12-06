/**
 * Minimal structural shapes the primitives need. Any storefront's own product
 * model (e.g. the generated GraphQL client types) satisfies these without mapping.
 */
export interface HeadlessImage {
  url: string
  altText?: string | null
}

export interface HeadlessMoney {
  amount: number
  currencyCode?: string
}

export interface HeadlessProduct {
  name: string
  isActive: boolean
  description?: string | null
  shortDescription?: string | null
  basePrice?: HeadlessMoney | null
  images?: HeadlessImage[] | null
}

export interface HeadlessProductOption {
  name: string
  value: string
}

export interface HeadlessProductVariant {
  isActive: boolean
  options: HeadlessProductOption[]
}

export interface HeadlessOptionGroup {
  name: string
}

export interface HeadlessCartItem {
  id: string
  quantity: number
  totalPrice: HeadlessMoney
  product: HeadlessProduct
}

export interface HeadlessCartTotals {
  subtotal?: HeadlessMoney | null
  tax?: HeadlessMoney | null
  shipping?: HeadlessMoney | null
  discount?: HeadlessMoney | null
  total?: HeadlessMoney | null
  itemCount?: number
}

export interface HeadlessCategory {
  id: string
  name: string
  slug?: string | null
}

export interface HeadlessCategoryNode<C extends HeadlessCategory = HeadlessCategory> {
  category: C
  children?: HeadlessCategoryNode<C>[] | null
  productCount?: number | null
}

export interface HeadlessFacetValue {
  value: string
  label?: string
  count?: number
}

export interface HeadlessFacet {
  name: string
  label?: string
  values: HeadlessFacetValue[]
}

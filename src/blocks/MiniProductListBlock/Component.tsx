import React from 'react'
import { MiniProductListProps } from '@/payload-types'
import { MiniProductList } from '@/components/products/mini-product-list'
import { getCachedProductsByIds } from '@/lib/server-catalog'

export const MiniProductListBlock: React.FC<MiniProductListProps> = async (props) => {
  // `product` is a text field holding the storefront product ID (see
  // src/fields/product-select/index.ts), so it is always a plain string here.
  const newArrivalsIds = props.newArrivals?.map((p) => p.product).filter(Boolean) || []
  const topRatedIds = props.topRated?.map((p) => p.product).filter(Boolean) || []
  const bestSellersIds = props.bestSellers?.map((p) => p.product).filter(Boolean) || []

  // Collect all unique IDs to fetch them at once
  const allIds = Array.from(new Set([...newArrivalsIds, ...topRatedIds, ...bestSellersIds]))
  
  if (allIds.length === 0) {
    return null
  }

  const allProducts = await getCachedProductsByIds(allIds)

  // Map fetched products back to their respective arrays
  const newArrivals = newArrivalsIds.map(id => allProducts.find(p => p.id === id)).filter(Boolean) as any
  const topRated = topRatedIds.map(id => allProducts.find(p => p.id === id)).filter(Boolean) as any
  const bestSellers = bestSellersIds.map(id => allProducts.find(p => p.id === id)).filter(Boolean) as any

  return (
    <MiniProductList 
      featureProducts={newArrivals}
      topReviewProducts={topRated}
      popularProducts={bestSellers}
    />
  )
}

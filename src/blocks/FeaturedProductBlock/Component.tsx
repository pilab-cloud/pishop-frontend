import React from 'react'
import { FeaturedProductProps } from '@/payload-types'
import { FeaturedProductSection } from '@/components/featured-product-section'
import { client } from '@/lib/client'

export const FeaturedProductBlock: React.FC<FeaturedProductProps> = async (props) => {
  const { title, product: productRel } = props

  if (!productRel) return null

  // `product` is a text field holding the storefront product ID (see
  // src/fields/product-select/index.ts), so it is always a plain string here.
  const productId = productRel
  let fetchedProduct = null
  
  try {
    const products = await client.getProductsByIds([productId])
    fetchedProduct = products[0]
  } catch (error) {
    console.error('Failed to fetch product for FeaturedProductBlock:', error)
  }

  if (!fetchedProduct) return null

  return (
    <FeaturedProductSection 
      title={title || undefined} 
      product={fetchedProduct} 
    />
  )
}

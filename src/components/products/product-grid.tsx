'use client'

import { Product } from '@/lib/client'
import { productToGaItem, track } from '@/lib/analytics'
import { ProductCard } from '@pishop/headless/product-card'
import Image from 'next/image'
import { useState } from 'react'
import ProductButtons from './product-buttons'

export type GridVariant = 'primary' | 'secondary' | 'tertiary'

export type ProductTileProps = {
  product: Product
  index?: number
  listId?: string
  listName?: string
}

const ProductTile: React.FC<ProductTileProps> = ({ product, index, listId, listName }) => {
  const [hover, setHover] = useState(false)
  const [hasHovered, setHasHovered] = useState(false)

  const handleMouseEnter = () => {
    if (!hasHovered) setHasHovered(true)
    setHover(true)
  }

  const handleMouseLeave = () => {
    setHover(false)
  }

  const handleCardClick = (event: React.MouseEvent) => {
    const target = event.target as HTMLElement | null
    if (!target?.closest('a')) return
    track({
      name: 'select_item',
      params: {
        ...(listId ? { item_list_id: listId } : {}),
        ...(listName ? { item_list_name: listName } : {}),
        items: [productToGaItem(product, { index, listId, listName })],
      },
    })
  }

  return (
    <ProductCard.Root
      product={product}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onClick={handleCardClick}
      className={`
        relative
        border-border  bg-white
        p-6 hover:z-20
        transition-all ease-in-out
        origin-top scaled-product-tile
        `}
    >
      <ProductCard.Title className="font-sans text-foreground text-normal font-semibold mb-3 md:text-medium" />
      <p className="font-sans font-light text-md uppercase text-muted-foreground mb-6 md:text-md">
        Price:
        <ProductCard.Price className="ml-3 text-primary font-normal" />
      </p>

      <ProductCard.Image>
        {({ url, alt }) => (
          <Image
            alt={alt}
            src={url}
            width={300}
            height={200}
            className="w-full h-80 object-cover my-3 rounded-none md:h-80 lg:h-[250px]"
          />
        )}
      </ProductCard.Image>

      <ProductCard.Description className="font-sans text-sm text-muted-foreground line-clamp-2 mb-8" />

      <div className="absolute bottom-0 left-0 right-0">
        <div className="flex flex-row justify-center">
          {hasHovered && (
            <ProductButtons
              product={product}
              show={hover}
              handle={product.slug}
              index={index}
              listId={listId}
              listName={listName}
            />
          )}
        </div>
      </div>
    </ProductCard.Root>
  )
}

type ProductGridProps = {
  products: Product[]
  variant?: GridVariant
  listId?: string
  listName?: string
}

export const ProductGrid: React.FC<ProductGridProps> = ({ products, listId, listName }) => {
  return (
    <div
      className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4"
      style={{
        gap: '2px',
      }}
    >
      {products.map((product, index) => (
        <ProductTile
          key={product.id || index}
          product={product}
          index={index}
          listId={listId}
          listName={listName}
        />
      ))}
    </div>
  )
}

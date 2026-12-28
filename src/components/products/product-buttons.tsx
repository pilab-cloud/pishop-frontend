'use client'

import { AnimatePresence, motion } from 'framer-motion'
import { useRouter } from 'next/navigation'
import { FC, useCallback, useMemo } from 'react'
import { FaArrowsAltH, FaCartPlus, FaEye, FaHeart, FaRegHeart } from 'react-icons/fa'

import type { Product } from '@/lib/client'
import { productToGaItem, track } from '@/lib/analytics'
import { cn } from '@/lib/utils'
import { useCartStore } from '@/store/cart-store'
import { useWishlistStore } from '@/store/wishlist-store'
import { WishlistToggle } from '@pishop/headless/wishlist-toggle'
import { useTranslation } from 'react-i18next'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@ui/tooltip'

type ProductButtonsProps = {
  show: boolean
  product?: Product
  handle?: string
  index?: number
  listId?: string
  listName?: string
  notForSale?: boolean
  noWishlist?: boolean
  noCompare?: boolean
  hideDetails?: boolean
}

export const ProductButtons: FC<ProductButtonsProps> = ({
  show = false,
  product,
  handle,
  index,
  listId,
  listName,
  notForSale = false,
  noWishlist = false,
  noCompare = false,
  hideDetails = false,
}) => {
  const router = useRouter()
  const { addToCart, isLoading } = useCartStore()
  const { t } = useTranslation('catalog')
  const wishlistIds = useWishlistStore((state) => state.productIds)
  const inWishlist = Boolean(product && wishlistIds.includes(product.id))

  const resolvedHandle = handle ?? product?.slug ?? ''

  const isCartDisabled = useMemo(() => {
    if (notForSale) return true
    if (!product) return true
    return !product.isActive
  }, [notForSale, product])

  const buttonVariants = {
    hidden: {
      opacity: 0,
      scale: 0.8,
      y: 20,
      // transition: { duration: 0.2, delay: 0 },
    },
    visible: {
      opacity: 1,
      scale: 1,
      y: 0,
    },
  }

  const whileHover = {
    scale: 1.3,
    transition: { duration: 0.2, delay: 0 },
  }

  const handleAddToCart = useCallback(() => {
    if (!product || isCartDisabled) {
      return
    }

    void addToCart(product, 1)
  }, [addToCart, isCartDisabled, product])

  const handleNavigateTo = (location?: string) => () => {
    if (!location) return
    if (product) {
      track({
        name: 'select_item',
        params: {
          ...(listId ? { item_list_id: listId } : {}),
          ...(listName ? { item_list_name: listName } : {}),
          items: [productToGaItem(product, { index, listId, listName })],
        },
      })
    }

    router.push(location)
  }

  const baseButtonClasses =
    'rounded-full p-3 text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2'

  return (
    <TooltipProvider>
      <AnimatePresence>
        {show && (
          <div className="bottom-0 left-0 right-0 flex flex-row gap-2 pb-5">
            {!hideDetails && (
              <Tooltip delayDuration={0}>
                <TooltipTrigger asChild>
                  <motion.button
                    type="button"
                    animate="visible"
                    exit="hidden"
                    initial="hidden"
                    role="link"
                    aria-label={t('actions.viewDetails')}
                    data-href={resolvedHandle ? `/product/${resolvedHandle}` : undefined}
                    onClick={handleNavigateTo(
                      resolvedHandle ? `/product/${resolvedHandle}` : undefined,
                    )}
                    transition={{ duration: 0.2 }}
                    variants={buttonVariants}
                    whileHover={whileHover}
                    className={cn(
                      baseButtonClasses,
                      'bg-dana-gray drop-shadow cursor-pointer hover:bg-primary/90',
                    )}
                  >
                    <FaEye />
                  </motion.button>
                </TooltipTrigger>
                <TooltipContent>{t('actions.viewDetails')}</TooltipContent>
              </Tooltip>
            )}

            <Tooltip delayDuration={0}>
              <TooltipTrigger asChild>
                <motion.button
                  type="button"
                  animate="visible"
                  aria-label={t('actions.compareProduct')}
                  disabled={noCompare}
                  exit="hidden"
                  initial="hidden"
                  transition={{ duration: 0.2 }}
                  variants={buttonVariants}
                  whileHover={whileHover}
                  className={cn(
                    baseButtonClasses,
                    'bg-cta-hover drop-shadow',
                    noCompare
                      ? 'cursor-not-allowed opacity-60'
                      : 'cursor-pointer hover:bg-primary/90',
                  )}
                >
                  <FaArrowsAltH />
                </motion.button>
              </TooltipTrigger>
              <TooltipContent>{t('actions.compare')}</TooltipContent>
            </Tooltip>

            <Tooltip delayDuration={0}>
              <TooltipTrigger asChild>
                <WishlistToggle
                  asChild
                  active={inWishlist}
                  onActiveChange={() => {
                    if (!product) return
                    const wasInWishlist = inWishlist
                    useWishlistStore.getState().toggle(product.id)
                    track({
                      name: wasInWishlist ? 'remove_from_wishlist' : 'add_to_wishlist',
                      params: {
                        currency: product.basePrice?.currencyCode ?? 'HUF',
                        value: product.basePrice?.amount ?? 0,
                        items: [productToGaItem(product, { quantity: 1, index, listId, listName })],
                      },
                    })
                  }}
                  aria-label={inWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
                  disabled={noWishlist || !product}
                >
                  <motion.button
                    animate="visible"
                    exit="hidden"
                    initial="hidden"
                    transition={{ duration: 0.2 }}
                    variants={buttonVariants}
                    whileHover={whileHover}
                    className={cn(
                      baseButtonClasses,
                      inWishlist ? 'bg-primary text-black' : 'bg-cta-hover',
                      noWishlist || !product
                        ? 'cursor-not-allowed opacity-60'
                        : 'cursor-pointer hover:bg-primary/90',
                    )}
                  >
                    {inWishlist ? <FaHeart /> : <FaRegHeart />}
                  </motion.button>
                </WishlistToggle>
              </TooltipTrigger>
              <TooltipContent>
                {inWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
              </TooltipContent>
            </Tooltip>

            <Tooltip delayDuration={0}>
              <TooltipTrigger asChild>
                <motion.button
                  type="button"
                  animate="visible"
                  aria-label={t('actions.addToCart')}
                  aria-busy={isLoading}
                  disabled={isCartDisabled}
                  exit="hidden"
                  initial="hidden"
                  transition={{ duration: 0.2 }}
                  variants={buttonVariants}
                  whileHover={whileHover}
                  whileTap={{ scale: 0.95 }}
                  onClick={handleAddToCart}
                  className={cn(
                    baseButtonClasses,
                    'bg-cta-hover',
                    isCartDisabled
                      ? 'cursor-not-allowed opacity-60'
                      : 'cursor-pointer hover:bg-primary/90',
                  )}
                >
                  <FaCartPlus className={cn(isLoading && 'animate-pulse')} />
                </motion.button>
              </TooltipTrigger>
              <TooltipContent>
                {isCartDisabled ? t('actions.unavailable') : t('actions.addToCart')}
              </TooltipContent>
            </Tooltip>
          </div>
        )}
      </AnimatePresence>
    </TooltipProvider>
  )
}

export default ProductButtons

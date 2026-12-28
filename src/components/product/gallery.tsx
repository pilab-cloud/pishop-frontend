'use client'

import { Gallery as Headless } from '@pishop/headless/gallery'
import { GridTileImage } from '@/components/grid/tile'
import { useProduct, useUpdateURL } from '@/components/product/product-context'
import { track } from '@/lib/analytics'
import { Check, ChevronLeft, ChevronRight, ImageOff, Share2 } from 'lucide-react'
import Image from 'next/image'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

export function Gallery({
  images,
  productId,
  productName,
}: {
  images: { src: string; altText: string }[]
  productId?: string
  productName?: string
}) {
  const { t } = useTranslation('catalog')
  const { state, updateImage } = useProduct()
  const updateURL = useUpdateURL()
  const [copied, setCopied] = useState(false)

  const parsedIndex = state.image ? parseInt(state.image, 10) : 0
  const imageIndex = Number.isFinite(parsedIndex)
    ? Math.max(0, Math.min(parsedIndex, Math.max(images.length - 1, 0)))
    : 0
  const hasMultipleImages = images.length > 1

  const emitImageView = (nextIndex: number, interactionType: 'arrow' | 'thumbnail') => {
    if (!productId || images.length <= 1) return
    track({
      name: 'view_product_image',
      params: {
        item_id: productId,
        ...(productName ? { item_name: productName } : {}),
        image_index: nextIndex + 1,
        image_count: images.length,
        interaction_type: interactionType,
      },
    })
  }

  const setImageIndex = (index: number, interactionType: 'arrow' | 'thumbnail' = 'arrow') => {
    const next = (index + images.length) % images.length
    updateURL(updateImage(next.toString()))
    emitImageView(next, interactionType)
  }

  const handleCopyLink = async () => {
    if (typeof window === 'undefined') return
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      track({
        name: 'share',
        params: {
          method: 'copy_link',
          content_type: 'product',
          item_id: productId || window.location.pathname,
        },
      })
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <Headless.Root
      images={images}
      index={imageIndex}
      onIndexChange={(index) => {
        updateURL(updateImage(index.toString()))
        emitImageView(index, 'thumbnail')
      }}
      className="flex flex-col"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden border border-border bg-background sm:aspect-square">
        <Headless.Main>
          {(currentImage) =>
            currentImage && currentImage.src ? (
              <div className="relative h-full w-full p-4 sm:p-6">
                <div className="relative h-full w-full">
                  <Image
                    className="object-contain"
                    fill
                    sizes="(min-width: 1024px) 58vw, 100vw"
                    alt={currentImage.altText}
                    src={currentImage.src}
                    priority={true}
                    itemProp="image"
                  />
                </div>
              </div>
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-muted text-muted-foreground">
                <ImageOff className="size-10" aria-hidden="true" />
                <p className="text-sm">{t('product.noImage')}</p>
              </div>
            )
          }
        </Headless.Main>

        {hasMultipleImages && (
          <>
            <button
              type="button"
              onClick={() => setImageIndex(imageIndex - 1)}
              aria-label={t('product.previousImage')}
              className="absolute left-3 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-background text-foreground transition-colors duration-150 hover:border-cta focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            >
              <ChevronLeft className="size-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setImageIndex(imageIndex + 1)}
              aria-label={t('product.nextImage')}
              className="absolute right-3 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-background text-foreground transition-colors duration-150 hover:border-cta focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            >
              <ChevronRight className="size-5" aria-hidden="true" />
            </button>
            <span className="absolute bottom-3 right-3 rounded-sm bg-dana-dark/80 px-2 py-0.5 font-heading text-xs font-bold text-white">
              {imageIndex + 1} / {images.length}
            </span>
          </>
        )}
      </div>

      {hasMultipleImages && (
        <Headless.Thumbnails
          max={8}
          buttonClassName="h-full w-full"
          className="mt-3 flex items-center gap-2 overflow-x-auto pb-1 [&>li]:size-16 [&>li]:shrink-0 sm:[&>li]:size-20"
        >
          {(image, { active }) => (
            <GridTileImage
              alt={image.altText}
              src={image.src}
              width={80}
              height={80}
              active={active}
            />
          )}
        </Headless.Thumbnails>
      )}

      <div className="mt-3 flex items-center justify-end">
        <button
          type="button"
          onClick={() => void handleCopyLink()}
          className="inline-flex h-9 items-center gap-2 rounded-none border border-border bg-background px-3 font-heading text-xs font-bold uppercase tracking-wide text-foreground transition-colors duration-150 hover:border-cta focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          {copied ? (
            <>
              <Check className="size-3.5 text-success" aria-hidden="true" />
              <span>{t('product.linkCopied')}</span>
            </>
          ) : (
            <>
              <Share2 className="size-3.5" aria-hidden="true" />
              <span>{t('product.copyLink')}</span>
            </>
          )}
        </button>
      </div>
    </Headless.Root>
  )
}

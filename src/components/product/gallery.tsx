'use client'

import { Gallery as Headless } from '@pishop/headless/gallery'
import { GridTileImage } from '@/components/grid/tile'
import { useProduct, useUpdateURL } from '@/components/product/product-context'
import { Instagram, Twitter } from 'lucide-react'
import Image from 'next/image'
import { useMemo } from 'react'

export function Gallery({ images }: { images: { src: string; altText: string }[] }) {
  const { state, updateImage } = useProduct()
  const updateURL = useUpdateURL()
  const imageIndex = state.image ? parseInt(state.image) : 0

  const shareUrl = typeof window !== 'undefined' ? window.location.href : ''
  const shareTitle = 'Check out this product!'

  const shareLinks = useMemo(
    () => ({
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`,
      twitter: `https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareTitle)}`,
      instagram: '#',
      google: `https://plus.google.com/share?url=${encodeURIComponent(shareUrl)}`,
    }),
    [shareUrl, shareTitle],
  )

  const handleShare = (platform: keyof typeof shareLinks) => {
    if (platform === 'instagram') {
      return
    }
    window.open(shareLinks[platform], '_blank', 'width=600,height=400')
  }

  return (
    <Headless.Root
      images={images}
      index={imageIndex}
      onIndexChange={(index) => updateURL(updateImage(index.toString()))}
      className="flex flex-col"
    >
      <div className="relative aspect-square w-full overflow-hidden bg-white">
        <Headless.Main>
          {(currentImage) =>
            currentImage ? (
              <Image
                className="h-full w-full object-contain"
                fill
                sizes="(min-width: 1024px) 50vw, 100vw"
                alt={currentImage.altText}
                src={currentImage.src}
                priority={true}
                itemProp="image"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-muted">
                <div className="text-center">
                  <div className="mb-2 text-6xl text-muted-foreground">📷</div>
                  <p className="text-sm text-muted-foreground">No image available</p>
                </div>
              </div>
            )
          }
        </Headless.Main>
      </div>

      <Headless.Thumbnails
        max={5}
        buttonClassName="h-full w-full"
        className="mt-6 flex items-center justify-center gap-2 overflow-auto [&>li]:h-20 [&>li]:w-20 [&>li]:flex-shrink-0"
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

      <div className="mt-6 flex items-center gap-4">
        <span className="text-sm font-medium text-foreground">SHARE THIS:</span>
        <div className="flex gap-3">
          <button
            onClick={() => handleShare('facebook')}
            className="flex h-8 w-8 items-center justify-center rounded-sm border border-border bg-white text-foreground transition-colors hover:bg-muted"
            aria-label="Share on Facebook"
          >
            <span className="text-sm font-bold">f</span>
          </button>
          <button
            onClick={() => handleShare('twitter')}
            className="flex h-8 w-8 items-center justify-center rounded-sm border border-border bg-white text-foreground transition-colors hover:bg-muted"
            aria-label="Share on Twitter"
          >
            <Twitter className="h-4 w-4" />
          </button>
          <button
            onClick={() => handleShare('instagram')}
            className="flex h-8 w-8 items-center justify-center rounded-sm border border-border bg-dana-dark text-white transition-colors hover:bg-dana-gray"
            aria-label="Share on Instagram"
          >
            <Instagram className="h-4 w-4" />
          </button>
          <button
            onClick={() => handleShare('google')}
            className="flex h-8 w-8 items-center justify-center rounded-sm border border-border bg-white text-foreground transition-colors hover:bg-muted"
            aria-label="Share on Google"
          >
            <span className="text-sm font-bold">G</span>
          </button>
        </div>
      </div>
    </Headless.Root>
  )
}

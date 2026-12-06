'use client'

import { Slot } from '@radix-ui/react-slot'
import * as React from 'react'

export type GalleryImage = { src: string; altText: string }

type Ctx = {
  images: GalleryImage[]
  index: number
  setIndex: (index: number) => void
}

const GalleryContext = React.createContext<Ctx | null>(null)

function useGallery() {
  const ctx = React.useContext(GalleryContext)
  if (!ctx) throw new Error('Gallery parts must be rendered inside <Gallery.Root>')
  return ctx
}

type AsChild = { asChild?: boolean }

/** `index` is controlled so the caller can sync it with the URL. Out-of-range values fall back to 0. */
function Root({
  images,
  index,
  onIndexChange,
  asChild,
  ...props
}: Omit<React.HTMLAttributes<HTMLElement>, 'onChange'> &
  AsChild & { images: GalleryImage[]; index: number; onIndexChange: (index: number) => void }) {
  const safeIndex = index >= 0 && index < images.length ? index : 0
  const ctx = React.useMemo(
    () => ({ images, index: safeIndex, setIndex: onIndexChange }),
    [images, safeIndex, onIndexChange],
  )
  const Comp = asChild ? Slot : 'div'
  return (
    <GalleryContext.Provider value={ctx}>
      <Comp data-count={images.length} {...props} />
    </GalleryContext.Provider>
  )
}

/** Render prop gets the current image, or `null` so the theme can draw an empty state. */
function Main({ children }: { children: (image: GalleryImage | null) => React.ReactNode }) {
  const { images, index } = useGallery()
  return <>{children(images[index] ?? null)}</>
}

/** Renders nothing for a single image. `children` renders the thumbnail content. */
function Thumbnails({
  children,
  max,
  buttonClassName,
  asChild,
  ...props
}: Omit<React.HTMLAttributes<HTMLUListElement>, 'children'> &
  AsChild & {
    max?: number
    buttonClassName?: string
    children: (image: GalleryImage, state: { index: number; active: boolean }) => React.ReactNode
  }) {
  const { images, index, setIndex } = useGallery()
  if (images.length < 2) return null
  const Comp = asChild ? Slot : 'ul'
  return (
    <Comp {...props}>
      {images.slice(0, max).map((image, i) => (
        <li key={image.src}>
          <button
            type="button"
            aria-label={`Show image ${i + 1} of ${images.length}`}
            aria-current={i === index}
            data-state={i === index ? 'active' : 'inactive'}
            onClick={() => setIndex(i)}
            className={buttonClassName}
          >
            {children(image, { index: i, active: i === index })}
          </button>
        </li>
      ))}
    </Comp>
  )
}

export const Gallery = { Root, Main, Thumbnails }
export { useGallery }

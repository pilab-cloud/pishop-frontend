import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { unstable_cache } from 'next/cache'
import { ImageResponse } from 'next/og'
import type { NextRequest } from 'next/server'
import sharp from 'sharp'

import LogoIcon from '@/components/icons/logo'
import { getSiteBaseUrl, storeConfig } from '@/config/store.config'
import { client } from '@/lib/client'
import type { Product } from '@/lib/client/types'
import {
  buildProductOgCardData,
  PRODUCT_OG_HEIGHT,
  PRODUCT_OG_WIDTH,
  type ProductOgSpecItem,
} from '@/lib/product-og'
import { resolveProductImageUrl } from '@/lib/product-seo'

export const dynamic = 'force-dynamic'

const CACHE_HEADERS = {
  'Cache-Control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800',
}

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store',
}

type FontConfig = {
  name: string
  data: Buffer
  style: 'normal'
  weight: 400 | 700
}

let cachedFontsPromise: Promise<FontConfig[]> | null = null

function loadFonts(): Promise<FontConfig[]> {
  if (!cachedFontsPromise) {
    cachedFontsPromise = (async () => {
      try {
        const [bold, regular] = await Promise.all([
          readFile(join(process.cwd(), 'fonts/Inter-Bold.ttf')),
          readFile(join(process.cwd(), 'fonts/Inter-Regular.ttf')),
        ])
        return [
          { name: 'Inter', data: bold, style: 'normal' as const, weight: 700 as const },
          { name: 'Inter', data: regular, style: 'normal' as const, weight: 400 as const },
        ]
      } catch {
        return []
      }
    })()
  }
  return cachedFontsPromise
}

class OgProductNotFoundError extends Error {
  constructor(slug: string) {
    super(`Product not found for OG image: ${slug}`)
  }
}

async function getCachedProductForOg(slug: string): Promise<Product | null> {
  try {
    return await unstable_cache(
      async (): Promise<Product> => {
        const product = await client.getProduct(slug)
        if (!product) {
          throw new OgProductNotFoundError(slug)
        }
        return product
      },
      ['product-og', slug],
      {
        revalidate: 1800,
        tags: ['products', `product:${slug}`],
      },
    )()
  } catch (error) {
    if (error instanceof OgProductNotFoundError) {
      return null
    }
    return null
  }
}

/**
 * Fetches the product image and normalizes it into a bounded PNG data URI via sharp.
 * Ensures AVIF, WebP, progressive JPEG, and huge images always render reliably in Satori
 * without risking a 500 error on broken/slow external image hosts.
 */
async function fetchProductImageDataUri(imageUrl: string | null): Promise<string | null> {
  if (!imageUrl) return null
  try {
    const response = await fetch(imageUrl, {
      signal: AbortSignal.timeout(3000),
      headers: {
        Accept: 'image/png,image/jpeg,image/webp,image/*;q=0.8',
      },
    })
    if (!response.ok) return null
    const arrayBuffer = await response.arrayBuffer()
    if (arrayBuffer.byteLength === 0 || arrayBuffer.byteLength > 10 * 1024 * 1024) {
      return null
    }

    const pngBuffer = await sharp(Buffer.from(arrayBuffer))
      .rotate()
      .resize(760, 760, { fit: 'inside', withoutEnlargement: true })
      .png({ compressionLevel: 6 })
      .toBuffer()

    return `data:image/png;base64,${pngBuffer.toString('base64')}`
  } catch {
    return null
  }
}

function chunkIntoRows<T>(items: T[], perRow: number): T[][] {
  const rows: T[][] = []
  for (let i = 0; i < items.length; i += perRow) {
    rows.push(items.slice(i, i + perRow))
  }
  return rows
}

function availabilityColors(tone: 'inStock' | 'backorder' | 'outOfStock') {
  if (tone === 'inStock') {
    return { bg: 'rgba(31, 157, 85, 0.16)', border: 'rgba(31, 157, 85, 0.5)', text: '#4ade80', dot: '#22c55e' }
  }
  if (tone === 'backorder') {
    return { bg: 'rgba(245, 198, 21, 0.16)', border: 'rgba(245, 198, 21, 0.5)', text: '#f5c615', dot: '#f5c615' }
  }
  return { bg: 'rgba(217, 35, 45, 0.16)', border: 'rgba(217, 35, 45, 0.5)', text: '#f87171', dot: '#ef4444' }
}

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params
  const [product, fonts] = await Promise.all([getCachedProductForOg(slug), loadFonts()])

  if (!product) {
    return new ImageResponse(
      (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            width: '100%',
            height: '100%',
            background: '#141414',
            color: '#ffffff',
            fontFamily: 'Inter, sans-serif',
            alignItems: 'center',
            justifyContent: 'center',
            borderTop: '8px solid #f5c615',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
            <LogoIcon width={64} height={48} />
            <span style={{ fontSize: 54, fontWeight: 700 }}>{storeConfig.name}</span>
          </div>
        </div>
      ),
      {
        width: PRODUCT_OG_WIDTH,
        height: PRODUCT_OG_HEIGHT,
        fonts,
        headers: NO_STORE_HEADERS,
      },
    )
  }

  const baseUrl = getSiteBaseUrl()
  const allowLocalhost =
    process.env.NODE_ENV !== 'production' &&
    /^http:\/\/(localhost|127\.0\.0\.1)\b/i.test(baseUrl)

  const rawImageUrl = resolveProductImageUrl(product.images?.[0]?.url, baseUrl, allowLocalhost)
  const imageDataUri = await fetchProductImageDataUri(rawImageUrl)

  const card = buildProductOgCardData(product, {
    storeName: storeConfig.name,
    locale: storeConfig.defaultLocale,
    defaultCurrency: storeConfig.defaultCurrency,
  })

  const badgeColors = availabilityColors(card.availabilityTone)
  const specRows: ProductOgSpecItem[][] = chunkIntoRows(card.specs, 2)
  const titleFontSize = card.title.length > 52 ? 32 : card.title.length > 36 ? 36 : 40

  return new ImageResponse(
    (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          width: '100%',
          height: '100%',
          background: '#141414',
          color: '#ffffff',
          fontFamily: 'Inter, sans-serif',
        }}
      >
        {/* Top Dana Gold brand stripe */}
        <div style={{ display: 'flex', width: '100%', height: 8, background: '#f5c615' }} />

        {/* Main 2-column content area */}
        <div
          style={{
            display: 'flex',
            flex: 1,
            width: '100%',
            padding: '28px 34px',
            gap: 32,
          }}
        >
          {/* Left: Clean product photo stage */}
          <div
            style={{
              display: 'flex',
              position: 'relative',
              width: 430,
              height: '100%',
              background: '#ffffff',
              border: '1px solid #2e2e2e',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 28,
            }}
          >
            {imageDataUri ? (
              // eslint-disable-next-line @next/next/no-img-element -- Satori ImageResponse requires <img>
              <img
                alt={card.title}
                src={imageDataUri}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'contain',
                }}
              />
            ) : (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 14,
                  color: '#6b6b6b',
                }}
              >
                <LogoIcon width={96} height={72} />
                <span style={{ fontSize: 22, fontWeight: 700, color: '#212121' }}>
                  {card.brand}
                </span>
              </div>
            )}

            {card.discountPercent !== null ? (
              <div
                style={{
                  display: 'flex',
                  position: 'absolute',
                  top: 16,
                  left: 16,
                  background: '#d9232d',
                  color: '#ffffff',
                  fontSize: 22,
                  fontWeight: 700,
                  padding: '6px 14px',
                  letterSpacing: '0.02em',
                }}
              >
                -{card.discountPercent}%
              </div>
            ) : null}
          </div>

          {/* Right: Brand, title, item specs/props grid, and price bar */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              flex: 1,
              height: '100%',
              justifyContent: 'space-between',
            }}
          >
            {/* Upper block: meta badges + title + specs */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* Top pills row */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  width: '100%',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span
                    style={{
                      fontSize: 18,
                      fontWeight: 700,
                      color: '#f5c615',
                      textTransform: 'uppercase',
                      letterSpacing: '0.08em',
                    }}
                  >
                    {card.brand}
                  </span>
                  {card.category ? (
                    <span style={{ fontSize: 17, fontWeight: 400, color: '#9a9a9a' }}>
                      · {card.category}
                    </span>
                  ) : null}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  {card.rating ? (
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        background: 'rgba(245, 198, 21, 0.14)',
                        border: '1px solid rgba(245, 198, 21, 0.4)',
                        padding: '5px 12px',
                        fontSize: 16,
                        fontWeight: 700,
                        color: '#f5c615',
                      }}
                    >
                      <span>★ {card.rating.value}</span>
                      <span style={{ color: '#d4d4d4', fontWeight: 400 }}>
                        ({card.rating.count})
                      </span>
                    </div>
                  ) : null}

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      background: badgeColors.bg,
                      border: `1px solid ${badgeColors.border}`,
                      padding: '5px 12px',
                      fontSize: 16,
                      fontWeight: 700,
                      color: badgeColors.text,
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        width: 8,
                        height: 8,
                        borderRadius: 9999,
                        background: badgeColors.dot,
                      }}
                    />
                    <span>{card.availabilityLabel}</span>
                  </div>
                </div>
              </div>

              {/* Product Title */}
              <div
                style={{
                  display: 'flex',
                  fontSize: titleFontSize,
                  fontWeight: 700,
                  lineHeight: 1.18,
                  color: '#ffffff',
                }}
              >
                {card.title}
              </div>

              {/* Item Properties / Specifications Grid (2 columns, up to 3 rows) */}
              {specRows.length > 0 ? (
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                    marginTop: 4,
                  }}
                >
                  {specRows.map((row, rowIdx) => (
                    <div key={rowIdx} style={{ display: 'flex', gap: 10, width: '100%' }}>
                      {row.map((spec) => (
                        <div
                          key={`${spec.label}-${spec.value}`}
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            flex: 1,
                            background: '#212121',
                            border: '1px solid #333333',
                            padding: '10px 14px',
                            gap: 3,
                          }}
                        >
                          <span
                            style={{
                              fontSize: 13,
                              fontWeight: 700,
                              color: '#9a9a9a',
                              textTransform: 'uppercase',
                              letterSpacing: '0.07em',
                            }}
                          >
                            {spec.label}
                          </span>
                          <span
                            style={{
                              fontSize: 18,
                              fontWeight: 700,
                              color: '#f5f5f5',
                            }}
                          >
                            {spec.value}
                          </span>
                        </div>
                      ))}
                      {row.length === 1 ? <div style={{ display: 'flex', flex: 1 }} /> : null}
                    </div>
                  ))}
                </div>
              ) : null}
            </div>

            {/* Bottom price & brand footer */}
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-end',
                justifyContent: 'space-between',
                borderTop: '1px solid #2e2e2e',
                paddingTop: 18,
                width: '100%',
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 14 }}>
                  <span
                    style={{
                      fontSize: 44,
                      fontWeight: 700,
                      color: '#f5c615',
                      lineHeight: 1,
                    }}
                  >
                    {card.priceFormatted}
                  </span>
                  {card.compareAtFormatted ? (
                    <span
                      style={{
                        fontSize: 22,
                        fontWeight: 400,
                        color: '#8a8a8a',
                        textDecoration: 'line-through',
                      }}
                    >
                      {card.compareAtFormatted}
                    </span>
                  ) : null}
                </div>
                {card.sku ? (
                  <span style={{ fontSize: 15, fontWeight: 400, color: '#8a8a8a' }}>
                    SKU: {card.sku}
                  </span>
                ) : null}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <LogoIcon width={40} height={30} />
                <span style={{ fontSize: 24, fontWeight: 700, color: '#e5e5e5' }}>
                  {card.storeName}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    ),
    {
      width: PRODUCT_OG_WIDTH,
      height: PRODUCT_OG_HEIGHT,
      fonts,
      headers: CACHE_HEADERS,
    },
  )
}

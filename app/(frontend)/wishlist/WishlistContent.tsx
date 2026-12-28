'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Heart, Loader2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { TrackItemList } from '@/components/consent/TrackItemList'
import { ProductGrid } from '@/components/products/product-grid'
import { client, type Product } from '@/lib/client'
import { useWishlistStore } from '@/store/wishlist-store'

export function WishlistContent() {
  const { productIds, hydrated, hydrate, clear } = useWishlistStore()

  useEffect(() => {
    if (!hydrated) hydrate()
  }, [hydrated, hydrate])

  if (!hydrated) {
    return (
      <div className="flex items-center justify-center py-24 text-muted-foreground">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        Loading your wish list...
      </div>
    )
  }

  if (productIds.length === 0) {
    return (
      <div className="py-20 text-center">
        <Heart className="mx-auto mb-4 h-10 w-10 text-muted-foreground" />
        <h1 className="mb-2 text-2xl font-bold">Your wish list is empty</h1>
        <p className="mb-6 text-sm text-muted-foreground">
          Tap the heart on any product to save it here for later.
        </p>
        <Button asChild>
          <Link href="/collections/all">Continue shopping</Link>
        </Button>
      </div>
    )
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-muted-foreground">
          {productIds.length} saved product{productIds.length !== 1 ? 's' : ''}
        </p>
        <Button variant="outline" onClick={clear}>
          Clear wish list
        </Button>
      </div>

      {/* Keyed so the fetch state resets when the saved list changes. */}
      <WishlistResults key={productIds.join(',')} ids={productIds} />
    </div>
  )
}

function WishlistResults({ ids }: { ids: string[] }) {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    client
      .getProductsByIds(ids)
      .then((result) => {
        if (!cancelled) setProducts(result)
      })
      .catch((err) => {
        console.error('Failed to load wishlist products:', err)
        if (!cancelled) setError('Could not load your wish list. Please try again later.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [ids])

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-muted-foreground">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        Loading your wish list...
      </div>
    )
  }

  if (error) {
    return <p className="py-8 text-sm text-destructive">{error}</p>
  }

  if (products.length === 0) {
    return (
      <p className="py-8 text-sm text-muted-foreground">
        The saved products are no longer available.
      </p>
    )
  }

  return (
    <>
      <TrackItemList listId="wishlist" listName="Wishlist" products={products} />
      <ProductGrid products={products} variant="secondary" listId="wishlist" listName="Wishlist" />
    </>
  )
}

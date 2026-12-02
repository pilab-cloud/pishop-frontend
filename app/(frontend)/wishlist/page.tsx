import { Suspense } from 'react'

import { BreadcrumbBar } from '@/components/products/breadcrumb-bar'
import { WishlistContent } from './WishlistContent'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export default function WishlistPage() {
  return (
    <>
      <BreadcrumbBar segments={[{ name: 'Wish list', href: '/wishlist' }]} />
      <div className="mx-auto max-w-[1280px] px-5 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold">Wish list</h1>
        </div>
        <Suspense fallback={<div className="py-24 text-center text-muted-foreground">Loading...</div>}>
          <WishlistContent />
        </Suspense>
      </div>
    </>
  )
}

import { Suspense } from 'react'

import { BreadcrumbBar } from '@/components/products/breadcrumb-bar'
import { AccountOrdersContent } from './AccountOrdersContent'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export default function AccountOrdersPage() {
  return (
    <>
      <BreadcrumbBar
        segments={[
          { name: 'My account', href: '/account' },
          { name: 'My orders', href: '/account/orders' },
        ]}
      />
      <div className="mx-auto max-w-[1280px] px-5 py-8">
        <Suspense
          fallback={<div className="py-24 text-center text-muted-foreground">Loading...</div>}
        >
          <AccountOrdersContent />
        </Suspense>
      </div>
    </>
  )
}

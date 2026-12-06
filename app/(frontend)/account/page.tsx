import { Suspense } from 'react'

import { BreadcrumbBar } from '@/components/products/breadcrumb-bar'
import { AccountContent } from './AccountContent'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export default function AccountPage() {
  return (
    <>
      <BreadcrumbBar segments={[{ name: 'My account', href: '/account' }]} />
      <div className="mx-auto max-w-[1280px] px-5 py-8">
        <Suspense fallback={<div className="py-24 text-center text-muted-foreground">Loading...</div>}>
          <AccountContent />
        </Suspense>
      </div>
    </>
  )
}

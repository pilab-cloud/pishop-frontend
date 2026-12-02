'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Loader2, LogOut, PackageSearch, User } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { FancyTitle } from '@/components/fancy-title'
import { handleLogout } from '@/components/auth/auth-handlers'
import { useAuthStore } from '@/store/auth-store'

export function AccountContent() {
  const { user, hydrated, hydrate, clear } = useAuthStore()
  const router = useRouter()

  useEffect(() => {
    if (!hydrated) hydrate()
  }, [hydrated, hydrate])

  const onLogout = async () => {
    await handleLogout()
    clear()
    router.refresh()
  }

  if (!hydrated) {
    return (
      <div className="flex items-center justify-center py-24 text-muted-foreground">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        Loading your account...
      </div>
    )
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md py-16 text-center">
        <User className="mx-auto mb-4 h-10 w-10 text-muted-foreground" />
        <h1 className="mb-2 text-2xl font-bold">You are not signed in</h1>
        <p className="mb-6 text-sm text-muted-foreground">
          Sign in to see your account details, or continue shopping as a guest.
        </p>
        <div className="flex justify-center gap-3">
          <Button asChild>
            <Link href="/login">Sign in</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/signup">Create account</Link>
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-8 text-center lg:text-left">
        <h1 className="text-3xl font-bold tracking-tight">My account</h1>
        <p className="text-muted-foreground">Manage your PiShop account</p>
      </div>

      <Card>
        <CardHeader>
          <h2 className="text-lg font-semibold">
            <FancyTitle label="Profile" />
          </h2>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Name</p>
            <p className="font-medium">
              {[user.firstName, user.lastName].filter(Boolean).join(' ') || '—'}
            </p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Email</p>
            <p className="font-medium">{user.email}</p>
          </div>
        </CardContent>
      </Card>

      <div className="mt-6 flex flex-wrap gap-3">
        <Button asChild variant="outline">
          <Link href="/order-tracking">
            <PackageSearch className="mr-2 h-4 w-4" />
            Track an order
          </Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/wishlist">Wish list</Link>
        </Button>
        <Button variant="outline" onClick={onLogout}>
          <LogOut className="mr-2 h-4 w-4" />
          Log out
        </Button>
      </div>
    </div>
  )
}

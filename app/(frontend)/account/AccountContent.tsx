'use client'

import { useEffect, useMemo, useState } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  History,
  Loader2,
  LogOut,
  Map as MapIcon,
  MapPin,
  PackageSearch,
  Search,
  Star,
  Trash2,
  User,
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { FancyTitle } from '@/components/fancy-title'
import { handleLogout } from '@/components/auth/auth-handlers'
import {
  fetchFoxPostPoints,
  savedPointToFoxPostPoint,
  type FoxPostPoint,
} from '@/lib/foxpost'
import { useAuthStore } from '@/store/auth-store'
import { usePickupPointsStore } from '@/store/pickup-points-store'

const FoxPostMap = dynamic(
  () => import('@/components/ui/foxpost-map').then((mod) => mod.FoxPostMap),
  {
    ssr: false,
    loading: () => (
      <div className="h-[360px] w-full bg-muted border border-border animate-pulse flex items-center justify-center text-sm text-muted-foreground">
        Loading map...
      </div>
    ),
  },
)

export function AccountContent() {
  const { user, hydrated, hydrate, clear } = useAuthStore()
  const {
    favorites,
    lastUsed,
    syncing,
    error: pickupError,
    hydrate: hydratePickupPoints,
    isFavorite,
    toggleFavorite,
    removeFavorite,
  } = usePickupPointsStore()
  const router = useRouter()

  const [browseOpen, setBrowseOpen] = useState(false)
  const [mapPoints, setMapPoints] = useState<FoxPostPoint[]>([])
  const [loadingPoints, setLoadingPoints] = useState(false)
  const [pointsError, setPointsError] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState('')

  useEffect(() => {
    if (!hydrated) hydrate()
  }, [hydrated, hydrate])

  useEffect(() => {
    if (hydrated && user) {
      void hydratePickupPoints(true)
    }
  }, [hydrated, user, hydratePickupPoints])

  useEffect(() => {
    if (!browseOpen || mapPoints.length > 0) return
    let cancelled = false
    const load = async () => {
      setLoadingPoints(true)
      setPointsError(null)
      try {
        const data = await fetchFoxPostPoints()
        if (!cancelled) setMapPoints(data)
      } catch (err) {
        if (!cancelled) {
          setPointsError(err instanceof Error ? err.message : 'Failed to load FoxPost points')
        }
      } finally {
        if (!cancelled) setLoadingPoints(false)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [browseOpen, mapPoints.length])

  const favoriteIds = useMemo(
    () => new Set(favorites.filter((f) => f.provider === 'foxpost').map((f) => f.operatorId)),
    [favorites],
  )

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

      <Card className="mt-6">
        <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
          <h2 className="text-lg font-semibold">
            <FancyTitle label="Saved Pickup Points" />
          </h2>
          {syncing && (
            <span className="inline-flex items-center text-xs text-muted-foreground">
              <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" />
              Syncing...
            </span>
          )}
        </CardHeader>
        <CardContent className="space-y-5">
          {pickupError && <p className="text-xs text-destructive">{pickupError}</p>}

          <div className="space-y-2">
            <p className="flex items-center gap-1.5 text-xs uppercase tracking-wide text-muted-foreground">
              <History className="h-3.5 w-3.5" />
              Last used
            </p>
            {lastUsed ? (
              <div className="flex flex-wrap items-center justify-between gap-3 border border-border bg-muted/40 p-3 rounded-none">
                <div className="min-w-0">
                  <p className="font-medium text-sm text-foreground">
                    {lastUsed.name}{' '}
                    <span className="font-mono text-xs text-muted-foreground">
                      ({lastUsed.operatorId})
                    </span>
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {lastUsed.address}
                    {lastUsed.variant ? ` • ${lastUsed.variant}` : ''}
                  </p>
                </div>
                {lastUsed.provider === 'foxpost' && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const full =
                        mapPoints.find((pt) => pt.operator_id === lastUsed.operatorId) ??
                        savedPointToFoxPostPoint(lastUsed)
                      void toggleFavorite(full, true)
                    }}
                    className="h-8 text-xs shrink-0"
                  >
                    <Star
                      className={
                        isFavorite(lastUsed.provider, lastUsed.operatorId)
                          ? 'mr-1.5 h-3.5 w-3.5 fill-primary text-primary'
                          : 'mr-1.5 h-3.5 w-3.5 text-muted-foreground'
                      }
                    />
                    {isFavorite(lastUsed.provider, lastUsed.operatorId)
                      ? 'Saved'
                      : 'Save to favorites'}
                  </Button>
                )}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                No pickup point used yet. Your next FoxPost selection at checkout will appear here.
              </p>
            )}
          </div>

          <div className="space-y-2">
            <p className="flex items-center gap-1.5 text-xs uppercase tracking-wide text-muted-foreground">
              <Star className="h-3.5 w-3.5" />
              Favorites ({favorites.length})
            </p>
            {favorites.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                You have no favorite pickup points saved yet.
              </p>
            ) : (
              <ul className="space-y-2">
                {favorites.map((fav) => (
                  <li
                    key={`${fav.provider}:${fav.operatorId}`}
                    className="flex flex-wrap items-center justify-between gap-3 border border-border bg-background p-3 rounded-none"
                  >
                    <div className="flex items-start gap-2 min-w-0">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-foreground" />
                      <div className="min-w-0">
                        <p className="font-medium text-sm text-foreground">
                          {fav.name}{' '}
                          <span className="font-mono text-xs text-muted-foreground">
                            ({fav.operatorId})
                          </span>
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {fav.address}
                          {fav.variant ? ` • ${fav.variant}` : ''}
                        </p>
                      </div>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => void removeFavorite(fav.provider, fav.operatorId, true)}
                      aria-label={`Remove ${fav.name} from favorites`}
                      className="h-8 px-2 text-xs text-muted-foreground hover:text-destructive shrink-0"
                    >
                      <Trash2 className="mr-1 h-3.5 w-3.5" />
                      Remove
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="border-t border-border pt-4 space-y-3">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setBrowseOpen((prev) => !prev)}
            >
              <MapIcon className="mr-2 h-4 w-4" />
              {browseOpen ? 'Hide FoxPost map' : 'Browse map & add favorite'}
            </Button>

            {browseOpen && (
              <div className="space-y-3">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search FoxPost lockers by city, address, ZIP, or ID..."
                    className="pl-9"
                  />
                </div>
                {loadingPoints ? (
                  <div className="flex h-[360px] items-center justify-center border border-border bg-muted text-sm text-muted-foreground">
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Loading FoxPost pickup points...
                  </div>
                ) : pointsError ? (
                  <p className="text-xs text-destructive">{pointsError}</p>
                ) : (
                  <FoxPostMap
                    points={mapPoints}
                    favoriteIds={favoriteIds}
                    lastUsedOperatorId={lastUsed?.provider === 'foxpost' ? lastUsed.operatorId : null}
                    searchQuery={searchTerm}
                    onSelectPoint={(pt) => {
                      if (!isFavorite('foxpost', pt.operator_id)) {
                        void toggleFavorite(pt, true)
                      }
                    }}
                    onToggleFavorite={(pt) => void toggleFavorite(pt, true)}
                    heightClassName="h-[360px]"
                  />
                )}
              </div>
            )}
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

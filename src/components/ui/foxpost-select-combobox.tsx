'use client'

import { History, Map as MapIcon, Maximize2, Search, Star } from 'lucide-react'
import dynamic from 'next/dynamic'
import * as React from 'react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  fetchFoxPostPoints,
  filterFoxPostPoints,
  matchesFoxPostPoint,
  savedPointToFoxPostPoint,
  type FoxPostPoint,
} from '@/lib/foxpost'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/store/auth-store'
import { usePickupPointsStore } from '@/store/pickup-points-store'

export type { FoxPostPoint } from '@/lib/foxpost'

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

interface FoxPostSelectComboboxProps {
  value?: string
  onChange?: (value: string) => void
  onPointSelect?: (point: FoxPostPoint | undefined) => void
  placeholder?: string
  className?: string
  showMap?: boolean
}

export function FoxPostSelectCombobox({
  value,
  onChange,
  onPointSelect,
  placeholder = 'Select FoxPost pickup point...',
  className,
  showMap = true,
}: FoxPostSelectComboboxProps) {
  const user = useAuthStore((s) => s.user)
  const { favorites, lastUsed, hydrate, isFavorite, toggleFavorite } = usePickupPointsStore()
  const [pickupPoints, setPickupPoints] = React.useState<FoxPostPoint[]>([])
  const [loading, setLoading] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [searchTerm, setSearchTerm] = React.useState('')
  const [mapOpen, setMapOpen] = React.useState(showMap)

  React.useEffect(() => {
    void hydrate(Boolean(user))
  }, [hydrate, user])

  const selectedPoint = pickupPoints.find((point) => matchesFoxPostPoint(point, value))
  const favoriteIds = React.useMemo(
    () => new Set(favorites.filter((f) => f.provider === 'foxpost').map((f) => f.operatorId)),
    [favorites],
  )
  const foxpostFavorites = React.useMemo(
    () => favorites.filter((f) => f.provider === 'foxpost'),
    [favorites],
  )
  const foxpostLastUsed = lastUsed?.provider === 'foxpost' ? lastUsed : null

  React.useEffect(() => {
    let cancelled = false
    const loadPoints = async () => {
      setLoading(true)
      try {
        setError(null)
        const data = await fetchFoxPostPoints()
        if (!cancelled) setPickupPoints(data)
      } catch (err) {
        if (!cancelled) {
          const errorMessage = err instanceof Error ? err.message : 'Failed to fetch pickup points'
          setError(errorMessage)
          console.error('Error fetching FoxPost pickup points:', err)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void loadPoints()
    return () => {
      cancelled = true
    }
  }, [])

  const notifiedValueRef = React.useRef<string | undefined>(undefined)
  React.useEffect(() => {
    if (!value || pickupPoints.length === 0) return
    if (notifiedValueRef.current === value) return
    const match = pickupPoints.find((point) => matchesFoxPostPoint(point, value))
    if (match) {
      notifiedValueRef.current = match.operator_id
      if (value !== match.operator_id) {
        onChange?.(match.operator_id)
      }
      onPointSelect?.(match)
    }
  }, [onChange, onPointSelect, pickupPoints, value])

  const handleSelectPoint = (point: FoxPostPoint) => {
    notifiedValueRef.current = point.operator_id
    onChange?.(point.operator_id)
    onPointSelect?.(point)
  }

  const handleValueChange = (nextValue: string) => {
    notifiedValueRef.current = nextValue
    onChange?.(nextValue)
    if (onPointSelect) {
      onPointSelect(pickupPoints.find((point) => matchesFoxPostPoint(point, nextValue)))
    }
  }

  const filteredPoints = React.useMemo(() => {
    if (!searchTerm) return pickupPoints.slice(0, 100)
    return filterFoxPostPoints(pickupPoints, { search: searchTerm }).slice(0, 50)
  }, [pickupPoints, searchTerm])

  if (error) {
    return (
      <div className="space-y-2">
        <Select disabled>
          <SelectTrigger className={cn('w-full', className)}>
            <SelectValue placeholder="Error loading pickup points" />
          </SelectTrigger>
        </Select>
        <p className="text-sm text-destructive">{error}</p>
      </div>
    )
  }

  const selectedIsFav = selectedPoint ? isFavorite('foxpost', selectedPoint.operator_id) : false

  return (
    <div className="space-y-3">
      {(foxpostLastUsed || foxpostFavorites.length > 0) && (
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
            Saved &amp; recent points
          </p>
          <div className="flex flex-wrap gap-1.5">
            {foxpostLastUsed && (
              <button
                type="button"
                onClick={() => {
                  const full =
                    pickupPoints.find((p) => p.operator_id === foxpostLastUsed.operatorId) ??
                    savedPointToFoxPostPoint(foxpostLastUsed)
                  handleSelectPoint(full)
                }}
                className={cn(
                  'inline-flex items-center gap-1.5 px-2.5 py-1 text-xs border rounded-sm transition-colors max-w-full',
                  value === foxpostLastUsed.operatorId
                    ? 'border-cta bg-cta text-dana-on-dark'
                    : 'border-border bg-muted text-foreground hover:border-foreground',
                )}
              >
                <History className="h-3 w-3 shrink-0" />
                <span className="truncate">
                  {foxpostLastUsed.name} ({foxpostLastUsed.operatorId})
                </span>
              </button>
            )}
            {foxpostFavorites
              .filter((f) => f.operatorId !== foxpostLastUsed?.operatorId)
              .slice(0, 5)
              .map((fav) => (
                <button
                  key={`${fav.provider}:${fav.operatorId}`}
                  type="button"
                  onClick={() => {
                    const full =
                      pickupPoints.find((p) => p.operator_id === fav.operatorId) ??
                      savedPointToFoxPostPoint(fav)
                    handleSelectPoint(full)
                  }}
                  className={cn(
                    'inline-flex items-center gap-1.5 px-2.5 py-1 text-xs border rounded-sm transition-colors max-w-full',
                    value === fav.operatorId
                      ? 'border-primary bg-primary text-foreground'
                      : 'border-border bg-background text-foreground hover:border-foreground',
                  )}
                >
                  <Star className="h-3 w-3 shrink-0 fill-primary text-primary" />
                  <span className="truncate">
                    {fav.name} ({fav.operatorId})
                  </span>
                </button>
              ))}
          </div>
        </div>
      )}

      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search pickup points..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-9"
        />
      </div>

      <Select
        value={selectedPoint ? selectedPoint.operator_id : value}
        onValueChange={handleValueChange}
        disabled={loading}
      >
        <SelectTrigger className={cn('w-full min-h-[44px] h-auto', className)}>
          <SelectValue
            placeholder={
              loading
                ? 'Loading FoxPost pickup points...'
                : selectedPoint
                  ? `${selectedPoint.name} (${selectedPoint.operator_id})`
                  : placeholder
            }
          />
        </SelectTrigger>
        <SelectContent className="max-h-80 w-[var(--radix-select-trigger-width)] max-w-[calc(100vw-1.5rem)]">
          {filteredPoints.length === 0 && !loading && (
            <div className="p-2 text-sm text-muted-foreground text-center">
              No pickup points found
            </div>
          )}
          {filteredPoints.map((point) => (
            <SelectItem key={point.operator_id || point.place_id} value={point.operator_id}>
              <div className="flex flex-col py-1">
                <span className="font-medium text-sm leading-tight">
                  {favoriteIds.has(point.operator_id) ? '★ ' : ''}
                  {point.name}
                </span>
                <span className="text-xs text-muted-foreground leading-tight">
                  {point.city}, {point.address}
                </span>
                <span className="text-xs text-muted-foreground leading-tight">
                  {point.operator_id} • {point.variant}
                </span>
              </div>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {selectedPoint && (
        <div className="flex flex-wrap items-center justify-between gap-2 border border-border bg-muted/40 px-3 py-2">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-foreground truncate">{selectedPoint.name}</p>
            <p className="text-xs text-muted-foreground truncate">
              {selectedPoint.address} • {selectedPoint.operator_id}
            </p>
            {!user && (
              <p className="text-[11px] text-muted-foreground mt-0.5">
                Saved locally. Sign in to sync favorites to your profile.
              </p>
            )}
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => void toggleFavorite(selectedPoint, Boolean(user))}
            className="h-8 text-xs shrink-0"
          >
            <Star
              className={cn(
                'mr-1.5 h-3.5 w-3.5',
                selectedIsFav ? 'fill-primary text-primary' : 'text-muted-foreground',
              )}
            />
            {selectedIsFav ? 'Saved' : 'Save favorite'}
          </Button>
        </div>
      )}

      {showMap && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setMapOpen((prev) => !prev)}
              className="h-8 text-xs"
            >
              <MapIcon className="mr-1.5 h-3.5 w-3.5" />
              {mapOpen ? 'Hide map' : 'Show map'}
            </Button>
            <Dialog>
              <DialogTrigger asChild>
                <Button type="button" size="sm" variant="ghost" className="h-8 text-xs">
                  <Maximize2 className="mr-1.5 h-3.5 w-3.5" />
                  Expand map
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-4xl w-[calc(100vw-1.5rem)] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>FoxPost pickup points map</DialogTitle>
                </DialogHeader>
                <FoxPostMap
                  points={pickupPoints}
                  selectedOperatorId={selectedPoint?.operator_id || value}
                  favoriteIds={favoriteIds}
                  lastUsedOperatorId={foxpostLastUsed?.operatorId ?? null}
                  searchQuery={searchTerm}
                  onSelectPoint={handleSelectPoint}
                  onToggleFavorite={(pt) => void toggleFavorite(pt, Boolean(user))}
                  heightClassName="h-[60vh]"
                />
              </DialogContent>
            </Dialog>
          </div>
          {mapOpen && (
            <FoxPostMap
              points={pickupPoints}
              selectedOperatorId={selectedPoint?.operator_id || value}
              favoriteIds={favoriteIds}
              lastUsedOperatorId={foxpostLastUsed?.operatorId ?? null}
              searchQuery={searchTerm}
              onSelectPoint={handleSelectPoint}
              onToggleFavorite={(pt) => void toggleFavorite(pt, Boolean(user))}
              heightClassName="h-[320px]"
            />
          )}
        </div>
      )}
    </div>
  )
}

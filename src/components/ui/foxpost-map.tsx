'use client'

import 'leaflet/dist/leaflet.css'

import * as React from 'react'
import { Clock, CreditCard, LocateFixed, MapPin, Star, X } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  clusterFoxPostPoints,
  filterFoxPostPoints,
  formatOpeningHoursSummary,
  getFoxPostLoadTone,
  stripFindMeHtml,
  type FoxPostFilterOptions,
  type FoxPostPoint,
} from '@/lib/foxpost'
import { cn } from '@/lib/utils'

interface FoxPostMapProps {
  points: FoxPostPoint[]
  selectedOperatorId?: string
  favoriteIds?: Set<string>
  lastUsedOperatorId?: string | null
  searchQuery?: string
  onSelectPoint: (point: FoxPostPoint) => void
  onToggleFavorite?: (point: FoxPostPoint) => void
  className?: string
  heightClassName?: string
}

const DEFAULT_CENTER: [number, number] = [47.1625, 19.5033] // Hungary centroid
const DEFAULT_ZOOM = 7

function createPinHtml(options: {
  selected: boolean
  favorite: boolean
  lastUsed: boolean
  loadTone: 'ok' | 'warn' | 'danger' | 'neutral'
  variant: string
}): string {
  // laf-ignore
  const bg = options.selected
    ? '#212121' // laf-ignore
    : options.favorite
      ? '#f5c615' // laf-ignore
      : options.lastUsed
        ? '#3b82f6' // laf-ignore
        : options.loadTone === 'danger'
          ? '#dc2626' // laf-ignore
          : options.loadTone === 'warn'
            ? '#d97706' // laf-ignore
            : '#16a34a' // laf-ignore
  // laf-ignore
  const fg = options.favorite && !options.selected ? '#111827' : '#ffffff'
  // laf-ignore
  const border = options.selected ? '#f5c615' : '#ffffff'
  const lowerVariant = options.variant.toLowerCase()
  const glyph = options.favorite
    ? '★'
    : lowerVariant.includes('z-pont')
      ? 'P'
      : lowerVariant.includes('z-box')
        ? 'Z'
        : 'A'
  const size = options.selected ? 30 : 24
  return `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${bg};color:${fg};border:2px solid ${border};display:flex;align-items:center;justify-content:center;font-size:${options.selected ? 13 : 11}px;font-weight:700;box-shadow:0 2px 6px rgba(0,0,0,0.3);cursor:pointer;">${glyph}</div>`
}

function createClusterHtml(count: number): string {
  const size = count >= 200 ? 40 : count >= 50 ? 34 : 28
  // laf-ignore
  return `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:#212121;color:#f5c615;border:2px solid #f5c615;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;box-shadow:0 2px 6px rgba(0,0,0,0.3);cursor:pointer;">${count}</div>`
}

export function FoxPostMap({
  points,
  selectedOperatorId,
  favoriteIds,
  lastUsedOperatorId,
  searchQuery,
  onSelectPoint,
  onToggleFavorite,
  className,
  heightClassName = 'h-[360px]',
}: FoxPostMapProps) {
  const containerRef = React.useRef<HTMLDivElement | null>(null)
  const mapRef = React.useRef<import('leaflet').Map | null>(null)
  const leafletRef = React.useRef<typeof import('leaflet') | null>(null)
  const layerGroupRef = React.useRef<import('leaflet').LayerGroup | null>(null)
  const [mapReady, setMapReady] = React.useState(false)
  const [zoom, setZoom] = React.useState(DEFAULT_ZOOM)
  const [bounds, setBounds] = React.useState<
    { south: number; west: number; north: number; east: number } | undefined
  >(undefined)
  const [variant, setVariant] = React.useState<NonNullable<FoxPostFilterOptions['variant']>>('all')
  const [open247Only, setOpen247Only] = React.useState(false)
  const [cardPaymentOnly, setCardPaymentOnly] = React.useState(false)
  const [inspected, setInspected] = React.useState<{
    point: FoxPostPoint
    forSelectedId?: string
  } | null>(null)
  const [dismissedForSelectedId, setDismissedForSelectedId] = React.useState<string | undefined>(
    undefined,
  )
  const [locating, setLocating] = React.useState(false)

  const selectedPoint = React.useMemo(
    () =>
      selectedOperatorId ? (points.find((pt) => pt.operator_id === selectedOperatorId) ?? null) : null,
    [points, selectedOperatorId],
  )
  const activePoint =
    inspected && inspected.forSelectedId === selectedOperatorId
      ? inspected.point
      : selectedPoint && dismissedForSelectedId !== selectedOperatorId
        ? selectedPoint
        : null

  const filteredPoints = React.useMemo(
    () =>
      filterFoxPostPoints(points, {
        search: searchQuery,
        variant,
        open247Only,
        cardPaymentOnly,
      }),
    [points, searchQuery, variant, open247Only, cardPaymentOnly],
  )

  // Initialize Leaflet dynamically on client only.
  React.useEffect(() => {
    let cancelled = false
    const initMap = async () => {
      if (!containerRef.current || mapRef.current) return
      const L = await import('leaflet')
      if (cancelled || !containerRef.current || mapRef.current) return
      leafletRef.current = L

      const map = L.map(containerRef.current, {
        center: DEFAULT_CENTER,
        zoom: DEFAULT_ZOOM,
        zoomControl: true,
        scrollWheelZoom: true,
      })

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(map)

      const layerGroup = L.layerGroup().addTo(map)
      mapRef.current = map
      layerGroupRef.current = layerGroup

      const syncViewport = () => {
        const b = map.getBounds().pad(0.15)
        setZoom(map.getZoom())
        setBounds({
          south: b.getSouth(),
          west: b.getWest(),
          north: b.getNorth(),
          east: b.getEast(),
        })
      }

      map.on('moveend zoomend', syncViewport)
      syncViewport()
      setMapReady(true)

      window.setTimeout(() => {
        if (mapRef.current) {
          mapRef.current.invalidateSize()
        }
      }, 150)
    }

    void initMap()
    return () => {
      cancelled = true
      if (mapRef.current) {
        mapRef.current.remove()
        mapRef.current = null
        layerGroupRef.current = null
      }
    }
  }, [])

  // Center map when selected point changes explicitly.
  React.useEffect(() => {
    if (!mapReady || !mapRef.current || !selectedPoint) return
    if (!Number.isFinite(selectedPoint.geolat) || !Number.isFinite(selectedPoint.geolng)) return
    if (mapRef.current.getZoom() < 13) {
      mapRef.current.setView([selectedPoint.geolat, selectedPoint.geolng], 14, { animate: true })
    } else {
      mapRef.current.panTo([selectedPoint.geolat, selectedPoint.geolng], { animate: true })
    }
  }, [mapReady, selectedPoint])

  // Render clustered/individual markers.
  React.useEffect(() => {
    const L = leafletRef.current
    const map = mapRef.current
    const layerGroup = layerGroupRef.current
    if (!mapReady || !L || !map || !layerGroup) return

    layerGroup.clearLayers()
    const items = clusterFoxPostPoints(filteredPoints, zoom, bounds)

    for (const item of items) {
      if (item.isCluster) {
        const size = item.count >= 200 ? 40 : item.count >= 50 ? 34 : 28
        const marker = L.marker([item.lat, item.lng], {
          icon: L.divIcon({
            html: createClusterHtml(item.count),
            className: 'foxpost-cluster-icon',
            iconSize: [size, size],
            iconAnchor: [size / 2, size / 2],
          }),
        })
        marker.on('click', () => {
          map.setView([item.lat, item.lng], Math.min(map.getZoom() + 2, 16), { animate: true })
        })
        marker.addTo(layerGroup)
      } else if (item.point) {
        const pt = item.point
        const selected = pt.operator_id === selectedOperatorId || activePoint?.operator_id === pt.operator_id
        const favorite = Boolean(favoriteIds?.has(pt.operator_id))
        const lastUsed = lastUsedOperatorId === pt.operator_id
        const size = selected ? 30 : 24
        const marker = L.marker([item.lat, item.lng], {
          title: `${pt.name} (${pt.operator_id})`,
          icon: L.divIcon({
            html: createPinHtml({
              selected,
              favorite,
              lastUsed,
              loadTone: getFoxPostLoadTone(pt.load),
              variant: pt.variant || '',
            }),
            className: 'foxpost-poi-icon',
            iconSize: [size, size],
            iconAnchor: [size / 2, size / 2],
          }),
        })
        marker.on('click', () => {
          setInspected({ point: pt, forSelectedId: selectedOperatorId })
          setDismissedForSelectedId(undefined)
        })
        marker.addTo(layerGroup)
      }
    }
  }, [mapReady, filteredPoints, zoom, bounds, selectedOperatorId, activePoint, favoriteIds, lastUsedOperatorId])

  const handleLocateMe = () => {
    if (!mapRef.current || typeof navigator === 'undefined' || !navigator.geolocation) return
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false)
        mapRef.current?.setView([pos.coords.latitude, pos.coords.longitude], 14, { animate: true })
      },
      () => {
        setLocating(false)
      },
      { enableHighAccuracy: false, timeout: 8000 },
    )
  }

  const variantButtons: Array<{ key: NonNullable<FoxPostFilterOptions['variant']>; label: string }> = [
    { key: 'all', label: 'All' },
    { key: 'a-box', label: 'A-BOX' },
    { key: 'z-box', label: 'Z-BOX' },
    { key: 'z-pont', label: 'Z-Pont' },
  ]

  const activeIsFavorite = activePoint ? Boolean(favoriteIds?.has(activePoint.operator_id)) : false
  const activeDirections = activePoint ? stripFindMeHtml(activePoint.findme) : ''
  const activeHours = activePoint ? formatOpeningHoursSummary(activePoint.open) : ''

  return (
    <div className={cn('space-y-2', className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {variantButtons.map((btn) => (
            <button
              key={btn.key}
              type="button"
              onClick={() => setVariant(btn.key)}
              className={cn(
                'px-2 py-1 text-xs font-medium border rounded-sm transition-colors',
                variant === btn.key
                  ? 'bg-cta text-dana-on-dark border-cta'
                  : 'bg-background text-foreground border-border hover:bg-muted',
              )}
            >
              {btn.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setOpen247Only((v) => !v)}
            className={cn(
              'px-2 py-1 text-xs font-medium border rounded-sm transition-colors',
              open247Only
                ? 'bg-primary text-foreground border-primary'
                : 'bg-background text-foreground border-border hover:bg-muted',
            )}
          >
            0-24
          </button>
          <button
            type="button"
            onClick={() => setCardPaymentOnly((v) => !v)}
            className={cn(
              'px-2 py-1 text-xs font-medium border rounded-sm transition-colors',
              cardPaymentOnly
                ? 'bg-primary text-foreground border-primary'
                : 'bg-background text-foreground border-border hover:bg-muted',
            )}
          >
            Card
          </button>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">{filteredPoints.length} POIs</span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleLocateMe}
            disabled={locating}
            className="h-7 px-2 text-xs"
          >
            <LocateFixed className="mr-1 h-3.5 w-3.5" />
            {locating ? 'Locating...' : 'Near me'}
          </Button>
        </div>
      </div>

      <div className="relative overflow-hidden border border-border rounded-none bg-muted">
        <div ref={containerRef} className={cn('w-full z-0', heightClassName)} />
        {!mapReady && (
          <div className="absolute inset-0 flex items-center justify-center bg-muted text-sm text-muted-foreground">
            Loading map...
          </div>
        )}
      </div>

      {activePoint && (
        <div className="border border-border bg-background p-3 space-y-2 rounded-none">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <MapPin className="h-4 w-4 shrink-0 text-foreground" />
                <span className="font-semibold text-sm text-foreground">{activePoint.name}</span>
                <span className="text-xs font-mono text-muted-foreground">
                  {activePoint.operator_id}
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                {activePoint.address} • {activePoint.variant}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setInspected(null)
                setDismissedForSelectedId(selectedOperatorId)
              }}
              aria-label="Close point details"
              className="p-1 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {(activeHours || activePoint.paymentOptionsString) && (
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
              {activeHours && (
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  {activeHours}
                </span>
              )}
              {activePoint.paymentOptionsString && (
                <span className="inline-flex items-center gap-1">
                  <CreditCard className="h-3.5 w-3.5" />
                  {activePoint.paymentOptionsString}
                </span>
              )}
            </div>
          )}

          {activeDirections && (
            <p className="text-xs text-muted-foreground whitespace-pre-line line-clamp-4">
              {activeDirections}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Button
              type="button"
              size="sm"
              onClick={() => onSelectPoint(activePoint)}
              className="h-8 text-xs"
            >
              Select point
            </Button>
            {onToggleFavorite && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => onToggleFavorite(activePoint)}
                className="h-8 text-xs"
              >
                <Star
                  className={cn(
                    'mr-1 h-3.5 w-3.5',
                    activeIsFavorite ? 'fill-primary text-primary' : 'text-muted-foreground',
                  )}
                />
                {activeIsFavorite ? 'Saved' : 'Save favorite'}
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

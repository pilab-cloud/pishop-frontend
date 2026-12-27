export interface FoxPostPoint {
  place_id: number
  operator_id: string
  name: string
  address: string
  zip: string
  city: string
  street: string
  geolat: number
  geolng: number
  variant: string
  depot: string
  isOutdoor: boolean
  country?: string
  findme?: string
  load?: string
  apmType?: string
  cardPayment?: boolean
  cashPayment?: boolean
  paymentOptions?: string[]
  paymentOptionsString?: string
  service?: string[]
  serviceString?: string
  open?: Record<string, string>
  iconUrl?: string
  closeDate?: string
}

export interface SavedPickupPoint {
  provider: string
  operatorId: string
  placeId?: number | null
  name: string
  address: string
  city: string
  zip: string
  street?: string | null
  variant?: string | null
  lat?: number | null
  lng?: number | null
  isOutdoor?: boolean | null
  label?: string | null
  lastUsedAt?: string | null
  savedAt: string
}

export interface FoxPostFilterOptions {
  search?: string
  variant?: 'all' | 'a-box' | 'z-box' | 'z-pont'
  open247Only?: boolean
  cardPaymentOnly?: boolean
}

export interface FoxPostClusterItem {
  key: string
  isCluster: boolean
  count: number
  lat: number
  lng: number
  points: FoxPostPoint[]
  point?: FoxPostPoint
}

export const DEFAULT_FOXPOST_CDN_URL = 'https://cdn.foxpost.hu/foxplus.json'

export function getFoxPostCdnUrl(): string {
  return process.env.NEXT_PUBLIC_FOXPOST_CDN_URL || DEFAULT_FOXPOST_CDN_URL
}

let cachedPoints: FoxPostPoint[] | null = null
let cachedPointsUrl: string | null = null
let inflightPromise: Promise<FoxPostPoint[]> | null = null
let inflightUrl: string | null = null

export function resetFoxPostPointsCache(): void {
  cachedPoints = null
  cachedPointsUrl = null
  inflightPromise = null
  inflightUrl = null
}

export async function fetchFoxPostPoints(url?: string): Promise<FoxPostPoint[]> {
  const targetUrl = (url || getFoxPostCdnUrl()).trim()
  if (cachedPoints && cachedPointsUrl === targetUrl) {
    return cachedPoints
  }
  if (inflightPromise && inflightUrl === targetUrl) {
    return inflightPromise
  }

  inflightUrl = targetUrl
  inflightPromise = (async () => {
    const response = await fetch(targetUrl)
    if (!response.ok) {
      throw new Error('Failed to fetch FoxPost data')
    }
    const data = (await response.json()) as FoxPostPoint[]
    if (Array.isArray(data) && data.length > 0) {
      cachedPoints = data
      cachedPointsUrl = targetUrl
    }
    return data
  })()

  try {
    return await inflightPromise
  } finally {
    if (inflightUrl === targetUrl) {
      inflightPromise = null
      inflightUrl = null
    }
  }
}

export function matchesFoxPostPoint(point: FoxPostPoint, rawValue?: string): boolean {
  if (!rawValue) return false
  return point.operator_id === rawValue || point.place_id.toString() === rawValue
}

export function isOpen247(point: FoxPostPoint): boolean {
  if (!point.open) return false
  const days = ['hetfo', 'kedd', 'szerda', 'csutortok', 'pentek', 'szombat', 'vasarnap']
  return days.every((day) => {
    const raw = (point.open?.[day] || '').replace(/\s+/g, '')
    return raw === '00:00-24:00' || raw === '00:00-23:59' || raw === '0:00-24:00'
  })
}

export function filterFoxPostPoints(
  points: FoxPostPoint[],
  options: FoxPostFilterOptions,
): FoxPostPoint[] {
  const query = (options.search || '').trim().toLowerCase()
  const variant = options.variant || 'all'

  return points.filter((point) => {
    if (variant !== 'all') {
      const v = (point.variant || '').toLowerCase()
      if (variant === 'a-box' && !v.includes('a-box')) return false
      if (variant === 'z-box' && !v.includes('z-box')) return false
      if (variant === 'z-pont' && !v.includes('z-pont')) return false
    }
    if (options.open247Only && !isOpen247(point)) {
      return false
    }
    if (options.cardPaymentOnly && !point.cardPayment) {
      return false
    }
    if (query) {
      const matches =
        (point.name || '').toLowerCase().includes(query) ||
        (point.city || '').toLowerCase().includes(query) ||
        (point.address || '').toLowerCase().includes(query) ||
        (point.zip || '').toLowerCase().includes(query) ||
        (point.operator_id || '').toLowerCase().includes(query)
      if (!matches) return false
    }
    return true
  })
}

/**
 * Lightweight zoom-aware grid clusterer so ~5,000 FoxPost POIs render smoothly on Leaflet
 * without extra clustering plugin dependencies.
 */
export function clusterFoxPostPoints(
  points: FoxPostPoint[],
  zoom: number,
  bounds?: { south: number; west: number; north: number; east: number },
): FoxPostClusterItem[] {
  const visible = points.filter((pt) => {
    if (!Number.isFinite(pt.geolat) || !Number.isFinite(pt.geolng)) return false
    if (!bounds) return true
    return (
      pt.geolat >= bounds.south &&
      pt.geolat <= bounds.north &&
      pt.geolng >= bounds.west &&
      pt.geolng <= bounds.east
    )
  })

  if (zoom >= 13 || visible.length <= 80) {
    return visible.map((pt) => ({
      key: `pt-${pt.operator_id}`,
      isCluster: false,
      count: 1,
      lat: pt.geolat,
      lng: pt.geolng,
      points: [pt],
      point: pt,
    }))
  }

  let cellSize = 0.04
  if (zoom <= 7) cellSize = 0.45
  else if (zoom <= 8) cellSize = 0.28
  else if (zoom <= 9) cellSize = 0.16
  else if (zoom <= 10) cellSize = 0.09
  else if (zoom <= 11) cellSize = 0.05
  else if (zoom === 12) cellSize = 0.025

  const buckets = new Map<string, FoxPostPoint[]>()
  for (const pt of visible) {
    const gx = Math.floor(pt.geolat / cellSize)
    const gy = Math.floor(pt.geolng / cellSize)
    const key = `${gx}:${gy}`
    const list = buckets.get(key)
    if (list) list.push(pt)
    else buckets.set(key, [pt])
  }

  const result: FoxPostClusterItem[] = []
  for (const [key, list] of buckets.entries()) {
    if (list.length === 1) {
      const pt = list[0]
      result.push({
        key: `pt-${pt.operator_id}`,
        isCluster: false,
        count: 1,
        lat: pt.geolat,
        lng: pt.geolng,
        points: [pt],
        point: pt,
      })
      continue
    }
    let latSum = 0
    let lngSum = 0
    for (const pt of list) {
      latSum += pt.geolat
      lngSum += pt.geolng
    }
    result.push({
      key: `cl-${key}`,
      isCluster: true,
      count: list.length,
      lat: latSum / list.length,
      lng: lngSum / list.length,
      points: list,
    })
  }
  return result
}

const HTML_ENTITIES: Record<string, string> = {
  '&nbsp;': ' ',
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
}

export function stripFindMeHtml(raw?: string): string {
  if (!raw) return ''
  let text = raw
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
  for (const [entity, char] of Object.entries(HTML_ENTITIES)) {
    text = text.split(entity).join(char)
  }
  return text
    .split('\n')
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join('\n')
}

export function formatOpeningHoursSummary(open?: Record<string, string>): string {
  if (!open) return ''
  const monFri = [open.hetfo, open.kedd, open.szerda, open.csutortok, open.pentek].map((v) =>
    (v || '').trim(),
  )
  const sat = (open.szombat || '').trim()
  const sun = (open.vasarnap || '').trim()

  const allSame =
    monFri.every((v) => v && v === monFri[0]) && sat === monFri[0] && sun === monFri[0]
  if (allSame) {
    const clean = monFri[0].replace(/\s+/g, '')
    if (clean === '00:00-24:00' || clean === '00:00-23:59' || clean === '0:00-24:00') {
      return '0-24 (Mon-Sun)'
    }
    return `Mon-Sun: ${monFri[0]}`
  }

  const parts: string[] = []
  if (monFri[0] && monFri.every((v) => v === monFri[0])) {
    parts.push(`Mon-Fri: ${monFri[0]}`)
  } else if (open.hetfo) {
    parts.push(`Mon: ${open.hetfo.trim()}`)
  }
  if (sat) parts.push(`Sat: ${sat}`)
  if (sun) parts.push(`Sun: ${sun}`)
  return parts.join(' • ')
}

export function getFoxPostLoadTone(load?: string): 'ok' | 'warn' | 'danger' | 'neutral' {
  const lower = (load || '').toLowerCase()
  if (lower.includes('normal')) return 'ok'
  if (lower.includes('medium')) return 'warn'
  if (lower.includes('over')) return 'danger'
  return 'neutral'
}

export function foxPostPointToSavedInput(point: FoxPostPoint, label?: string) {
  return {
    provider: 'foxpost',
    operatorId: point.operator_id,
    placeId: point.place_id || undefined,
    name: point.name,
    address: point.address,
    city: point.city,
    zip: point.zip,
    street: point.street || undefined,
    variant: point.variant || undefined,
    lat: Number.isFinite(point.geolat) ? point.geolat : undefined,
    lng: Number.isFinite(point.geolng) ? point.geolng : undefined,
    isOutdoor: Boolean(point.isOutdoor),
    label: label || undefined,
  }
}

export function savedPointToFoxPostPoint(saved: SavedPickupPoint): FoxPostPoint {
  return {
    place_id: saved.placeId ?? 0,
    operator_id: saved.operatorId,
    name: saved.name,
    address: saved.address,
    zip: saved.zip,
    city: saved.city,
    street: saved.street ?? saved.address,
    geolat: saved.lat ?? 47.4979,
    geolng: saved.lng ?? 19.0402,
    variant: saved.variant ?? 'FOXPOST',
    depot: '',
    isOutdoor: Boolean(saved.isOutdoor),
  }
}

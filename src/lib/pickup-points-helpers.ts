import type { SavedPickupPoint } from './foxpost.ts'

export const SAVED_PICKUP_POINTS_STORAGE_KEY = 'pishop:saved_pickup_points:v1'
export const MAX_FAVORITE_PICKUP_POINTS = 20

export interface StoredPickupPoints {
  favorites: SavedPickupPoint[]
  lastUsed: SavedPickupPoint | null
}

export function readStoredPickupPoints(
  storage: Pick<Storage, 'getItem'> | null | undefined,
): StoredPickupPoints {
  if (!storage) return { favorites: [], lastUsed: null }
  try {
    const raw = storage.getItem(SAVED_PICKUP_POINTS_STORAGE_KEY)
    if (!raw) return { favorites: [], lastUsed: null }
    const parsed = JSON.parse(raw) as Partial<StoredPickupPoints> | null
    if (!parsed || typeof parsed !== 'object') return { favorites: [], lastUsed: null }
    const favorites = Array.isArray(parsed.favorites)
      ? parsed.favorites.filter(
          (p): p is SavedPickupPoint =>
            Boolean(p && typeof p.operatorId === 'string' && typeof p.name === 'string'),
        )
      : []
    const lastUsed =
      parsed.lastUsed &&
      typeof parsed.lastUsed.operatorId === 'string' &&
      typeof parsed.lastUsed.name === 'string'
        ? parsed.lastUsed
        : null
    return { favorites, lastUsed }
  } catch {
    return { favorites: [], lastUsed: null }
  }
}

export function writeStoredPickupPoints(
  storage: Pick<Storage, 'setItem'> | null | undefined,
  data: StoredPickupPoints,
): void {
  if (!storage) return
  try {
    storage.setItem(SAVED_PICKUP_POINTS_STORAGE_KEY, JSON.stringify(data))
  } catch {
    // Ignore storage quota or privacy-mode errors.
  }
}

export function upsertFavoriteList(
  favorites: SavedPickupPoint[],
  nextPoint: SavedPickupPoint,
): SavedPickupPoint[] {
  const key = `${nextPoint.provider.toLowerCase()}:${nextPoint.operatorId}`
  const deduped = favorites.filter((f) => `${f.provider.toLowerCase()}:${f.operatorId}` !== key)
  return [nextPoint, ...deduped].slice(0, MAX_FAVORITE_PICKUP_POINTS)
}

export function removeFromFavoriteList(
  favorites: SavedPickupPoint[],
  provider: string,
  operatorId: string,
): SavedPickupPoint[] {
  const key = `${provider.toLowerCase()}:${operatorId}`
  return favorites.filter((f) => `${f.provider.toLowerCase()}:${f.operatorId}` !== key)
}

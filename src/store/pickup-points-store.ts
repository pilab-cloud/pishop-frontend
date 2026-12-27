import { create } from 'zustand'
import { client } from '@/lib/client'
import {
  foxPostPointToSavedInput,
  type FoxPostPoint,
  type SavedPickupPoint,
} from '@/lib/foxpost'
import {
  readStoredPickupPoints,
  removeFromFavoriteList,
  upsertFavoriteList,
  writeStoredPickupPoints,
  type StoredPickupPoints,
} from '@/lib/pickup-points-helpers'

function getLocalStorage(): Storage | null {
  if (typeof window === 'undefined') return null
  try {
    return window.localStorage
  } catch {
    return null
  }
}

function toLocalSavedPoint(point: FoxPostPoint, isLastUsed = false): SavedPickupPoint {
  const now = new Date().toISOString()
  const base = foxPostPointToSavedInput(point)
  return {
    provider: base.provider,
    operatorId: base.operatorId,
    placeId: base.placeId ?? null,
    name: base.name,
    address: base.address,
    city: base.city,
    zip: base.zip,
    street: base.street ?? null,
    variant: base.variant ?? null,
    lat: base.lat ?? null,
    lng: base.lng ?? null,
    isOutdoor: base.isOutdoor,
    label: base.label ?? null,
    lastUsedAt: isLastUsed ? now : null,
    savedAt: now,
  }
}

interface PickupPointsStoreState {
  favorites: SavedPickupPoint[]
  lastUsed: SavedPickupPoint | null
  hydrated: boolean
  syncing: boolean
  error: string | null
  hydrate: (authenticated?: boolean) => Promise<void>
  isFavorite: (provider: string, operatorId: string) => boolean
  toggleFavorite: (point: FoxPostPoint, authenticated?: boolean) => Promise<void>
  removeFavorite: (provider: string, operatorId: string, authenticated?: boolean) => Promise<void>
  recordLastUsed: (point: FoxPostPoint, authenticated?: boolean) => Promise<void>
}

export const usePickupPointsStore = create<PickupPointsStoreState>((set, get) => ({
  favorites: [],
  lastUsed: null,
  hydrated: false,
  syncing: false,
  error: null,

  hydrate: async (authenticated = false) => {
    const local = readStoredPickupPoints(getLocalStorage())
    set({
      favorites: local.favorites,
      lastUsed: local.lastUsed,
      hydrated: true,
      error: null,
    })

    if (!authenticated) return
    set({ syncing: true })
    try {
      const profile = await client.getMyPickupPoints()
      const next: StoredPickupPoints = {
        favorites: profile.favorites || [],
        lastUsed: profile.lastUsed ?? local.lastUsed,
      }
      writeStoredPickupPoints(getLocalStorage(), next)
      set({
        favorites: next.favorites,
        lastUsed: next.lastUsed,
        syncing: false,
      })
    } catch (err) {
      set({
        syncing: false,
        error: err instanceof Error ? err.message : 'Failed to load saved pickup points',
      })
    }
  },

  isFavorite: (provider, operatorId) => {
    const key = `${provider.toLowerCase()}:${operatorId}`
    return get().favorites.some((f) => `${f.provider.toLowerCase()}:${f.operatorId}` === key)
  },

  toggleFavorite: async (point, authenticated = false) => {
    const alreadySaved = get().isFavorite('foxpost', point.operator_id)
    if (alreadySaved) {
      await get().removeFavorite('foxpost', point.operator_id, authenticated)
      return
    }

    const optimisticPoint = toLocalSavedPoint(point, false)
    const nextFavorites = upsertFavoriteList(get().favorites, optimisticPoint)
    const nextData = { favorites: nextFavorites, lastUsed: get().lastUsed }
    writeStoredPickupPoints(getLocalStorage(), nextData)
    set({ favorites: nextFavorites, error: null })

    if (!authenticated) return
    set({ syncing: true })
    try {
      const resp = await client.saveFavoritePickupPoint(foxPostPointToSavedInput(point))
      if (resp.success && resp.profile) {
        const synced = {
          favorites: resp.profile.favorites,
          lastUsed: resp.profile.lastUsed ?? get().lastUsed,
        }
        writeStoredPickupPoints(getLocalStorage(), synced)
        set({ favorites: synced.favorites, lastUsed: synced.lastUsed, syncing: false })
      } else {
        set({
          syncing: false,
          error: resp.errors?.[0]?.message ?? 'Failed to save favorite pickup point',
        })
      }
    } catch (err) {
      set({
        syncing: false,
        error: err instanceof Error ? err.message : 'Failed to save favorite pickup point',
      })
    }
  },

  removeFavorite: async (provider, operatorId, authenticated = false) => {
    const nextFavorites = removeFromFavoriteList(get().favorites, provider, operatorId)
    const nextData = { favorites: nextFavorites, lastUsed: get().lastUsed }
    writeStoredPickupPoints(getLocalStorage(), nextData)
    set({ favorites: nextFavorites, error: null })

    if (!authenticated) return
    set({ syncing: true })
    try {
      const resp = await client.removeFavoritePickupPoint(provider, operatorId)
      if (resp.success && resp.profile) {
        const synced = {
          favorites: resp.profile.favorites,
          lastUsed: resp.profile.lastUsed ?? get().lastUsed,
        }
        writeStoredPickupPoints(getLocalStorage(), synced)
        set({ favorites: synced.favorites, lastUsed: synced.lastUsed, syncing: false })
      } else {
        set({
          syncing: false,
          error: resp.errors?.[0]?.message ?? 'Failed to remove favorite pickup point',
        })
      }
    } catch (err) {
      set({
        syncing: false,
        error: err instanceof Error ? err.message : 'Failed to remove favorite pickup point',
      })
    }
  },

  recordLastUsed: async (point, authenticated = false) => {
    const optimistic = toLocalSavedPoint(point, true)
    const nextData = { favorites: get().favorites, lastUsed: optimistic }
    writeStoredPickupPoints(getLocalStorage(), nextData)
    set({ lastUsed: optimistic, error: null })

    if (!authenticated) return
    try {
      const resp = await client.recordLastUsedPickupPoint(foxPostPointToSavedInput(point))
      if (resp.success && resp.profile) {
        const synced = {
          favorites: resp.profile.favorites,
          lastUsed: resp.profile.lastUsed ?? optimistic,
        }
        writeStoredPickupPoints(getLocalStorage(), synced)
        set({ favorites: synced.favorites, lastUsed: synced.lastUsed })
      }
    } catch {
      // Keep local last-used point even if profile sync fails silently.
    }
  },
}))

import { create } from 'zustand'

const STORAGE_KEY = 'ps_wishlist'

function readStoredIds(): string[] {
  if (typeof window === 'undefined') return []

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : []
  } catch {
    return []
  }
}

function writeStoredIds(ids: string[]): void {
  if (typeof window === 'undefined') return

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ids))
  } catch {
    // Storage can be unavailable (private mode, quota) — the in-memory list still works.
  }
}

interface WishlistState {
  productIds: string[]
  hydrated: boolean
  hydrate: () => void
  has: (productId: string) => boolean
  toggle: (productId: string) => void
  remove: (productId: string) => void
  clear: () => void
}

export const useWishlistStore = create<WishlistState>((set, get) => ({
  productIds: [],
  hydrated: false,

  hydrate: () => set({ productIds: readStoredIds(), hydrated: true }),

  has: (productId) => get().productIds.includes(productId),

  toggle: (productId) => {
    const current = get().productIds
    const next = current.includes(productId)
      ? current.filter((id) => id !== productId)
      : [...current, productId]

    writeStoredIds(next)
    set({ productIds: next, hydrated: true })
  },

  remove: (productId) => {
    const next = get().productIds.filter((id) => id !== productId)
    writeStoredIds(next)
    set({ productIds: next, hydrated: true })
  },

  clear: () => {
    writeStoredIds([])
    set({ productIds: [], hydrated: true })
  },
}))

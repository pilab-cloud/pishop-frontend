import { create } from 'zustand'
import { client } from '@/lib/client'
import type { SavedAddress, SavedAddressInput } from '@/lib/client/types'
import {
  applyDefaultLocally,
  hasMatchingSavedAddress,
  readStoredAddresses,
  sortSavedAddresses,
  writeStoredAddresses,
} from '@/lib/addresses-helpers'

function getLocalStorage(): Storage | null {
  if (typeof window === 'undefined') return null
  try {
    return window.localStorage
  } catch {
    return null
  }
}

interface AddressesStoreState {
  addresses: SavedAddress[]
  hydrated: boolean
  syncing: boolean
  error: string | null
  hydrate: (authenticated?: boolean) => Promise<void>
  saveAddress: (input: SavedAddressInput, authenticated?: boolean) => Promise<boolean>
  saveAddressIfNew: (input: SavedAddressInput, authenticated?: boolean) => Promise<void>
  updateAddress: (
    id: string,
    input: SavedAddressInput,
    authenticated?: boolean,
  ) => Promise<boolean>
  deleteAddress: (id: string, authenticated?: boolean) => Promise<boolean>
  setDefaultAddress: (id: string, authenticated?: boolean) => Promise<boolean>
  clear: () => void
}

export const useAddressesStore = create<AddressesStoreState>((set, get) => ({
  addresses: [],
  hydrated: false,
  syncing: false,
  error: null,

  hydrate: async (authenticated = false) => {
    const local = readStoredAddresses(getLocalStorage())
    set({
      addresses: sortSavedAddresses(local),
      hydrated: true,
      error: null,
    })

    if (!authenticated) return
    set({ syncing: true })
    try {
      const remote = await client.getMyAddresses()
      const sorted = sortSavedAddresses(remote)
      writeStoredAddresses(getLocalStorage(), sorted)
      set({ addresses: sorted, syncing: false, error: null })
    } catch (err) {
      set({
        syncing: false,
        error: err instanceof Error ? err.message : 'Failed to load saved addresses',
      })
    }
  },

  saveAddress: async (input, authenticated = false) => {
    const now = new Date().toISOString()
    const tempId = `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    const localAddr: SavedAddress = {
      id: tempId,
      type: input.type,
      isDefault: Boolean(input.isDefault),
      firstName: input.firstName.trim(),
      lastName: input.lastName.trim(),
      company: input.company?.trim() || null,
      taxId: input.taxId?.trim() || null,
      address1: input.address1.trim(),
      address2: input.address2?.trim() || null,
      city: input.city.trim(),
      province: input.province?.trim() || '',
      country: (input.country || 'HU').trim().toUpperCase(),
      zip: input.zip.trim(),
      phone: input.phone?.trim() || null,
      createdAt: now,
      updatedAt: now,
    }

    let next = [...get().addresses, localAddr]
    if (localAddr.isDefault) {
      next = applyDefaultLocally(next, tempId, localAddr.type)
    }
    const sorted = sortSavedAddresses(next)
    writeStoredAddresses(getLocalStorage(), sorted)
    set({ addresses: sorted, error: null })

    if (!authenticated) return true
    set({ syncing: true })
    try {
      const resp = await client.saveMyAddress(input)
      if (resp.success) {
        const synced = sortSavedAddresses(resp.addresses)
        writeStoredAddresses(getLocalStorage(), synced)
        set({ addresses: synced, syncing: false, error: null })
        return true
      }
      set({
        syncing: false,
        error: resp.errors?.[0]?.message || 'Failed to save address',
      })
      return false
    } catch (err) {
      set({
        syncing: false,
        error: err instanceof Error ? err.message : 'Failed to save address',
      })
      return false
    }
  },

  saveAddressIfNew: async (input, authenticated = false) => {
    if (!authenticated) return
    if (!input.address1.trim() || !input.city.trim() || !input.zip.trim()) return
    const existing = get().addresses
    if (hasMatchingSavedAddress(existing, input)) return
    const hasSameType = existing.some((a) => a.type === input.type || a.type === 'BOTH')
    try {
      await get().saveAddress(
        {
          ...input,
          isDefault: input.isDefault ?? !hasSameType,
        },
        authenticated,
      )
    } catch {
      // Best-effort profile save on checkout completion.
    }
  },

  updateAddress: async (id, input, authenticated = false) => {
    const now = new Date().toISOString()
    let next = get().addresses.map((a) =>
      a.id === id
        ? {
            ...a,
            type: input.type,
            isDefault: input.isDefault ?? a.isDefault,
            firstName: input.firstName.trim(),
            lastName: input.lastName.trim(),
            company: input.company?.trim() || null,
            taxId: input.taxId?.trim() || null,
            address1: input.address1.trim(),
            address2: input.address2?.trim() || null,
            city: input.city.trim(),
            province: input.province?.trim() || '',
            country: (input.country || 'HU').trim().toUpperCase(),
            zip: input.zip.trim(),
            phone: input.phone?.trim() || null,
            updatedAt: now,
          }
        : a,
    )
    if (input.isDefault) {
      next = applyDefaultLocally(next, id, input.type)
    }
    const sorted = sortSavedAddresses(next)
    writeStoredAddresses(getLocalStorage(), sorted)
    set({ addresses: sorted, error: null })

    if (!authenticated) return true
    set({ syncing: true })
    try {
      const resp = await client.updateMyAddress(id, input)
      if (resp.success) {
        const synced = sortSavedAddresses(resp.addresses)
        writeStoredAddresses(getLocalStorage(), synced)
        set({ addresses: synced, syncing: false, error: null })
        return true
      }
      set({
        syncing: false,
        error: resp.errors?.[0]?.message || 'Failed to update address',
      })
      return false
    } catch (err) {
      set({
        syncing: false,
        error: err instanceof Error ? err.message : 'Failed to update address',
      })
      return false
    }
  },

  deleteAddress: async (id, authenticated = false) => {
    const next = get().addresses.filter((a) => a.id !== id)
    writeStoredAddresses(getLocalStorage(), next)
    set({ addresses: next, error: null })

    if (!authenticated) return true
    set({ syncing: true })
    try {
      const resp = await client.deleteMyAddress(id)
      if (resp.success) {
        const synced = sortSavedAddresses(resp.addresses)
        writeStoredAddresses(getLocalStorage(), synced)
        set({ addresses: synced, syncing: false, error: null })
        return true
      }
      set({
        syncing: false,
        error: resp.errors?.[0]?.message || 'Failed to delete address',
      })
      return false
    } catch (err) {
      set({
        syncing: false,
        error: err instanceof Error ? err.message : 'Failed to delete address',
      })
      return false
    }
  },

  setDefaultAddress: async (id, authenticated = false) => {
    const target = get().addresses.find((a) => a.id === id)
    if (target) {
      const next = sortSavedAddresses(applyDefaultLocally(get().addresses, id, target.type))
      writeStoredAddresses(getLocalStorage(), next)
      set({ addresses: next, error: null })
    }

    if (!authenticated) return true
    set({ syncing: true })
    try {
      const resp = await client.setDefaultMyAddress(id)
      if (resp.success) {
        const synced = sortSavedAddresses(resp.addresses)
        writeStoredAddresses(getLocalStorage(), synced)
        set({ addresses: synced, syncing: false, error: null })
        return true
      }
      set({
        syncing: false,
        error: resp.errors?.[0]?.message || 'Failed to set default address',
      })
      return false
    } catch (err) {
      set({
        syncing: false,
        error: err instanceof Error ? err.message : 'Failed to set default address',
      })
      return false
    }
  },

  clear: () => {
    writeStoredAddresses(getLocalStorage(), [])
    set({ addresses: [], hydrated: false, syncing: false, error: null })
  },
}))

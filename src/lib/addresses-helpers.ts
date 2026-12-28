import type { SavedAddress, SavedAddressInput, SavedAddressType } from './client/types'

export const SAVED_ADDRESSES_STORAGE_KEY = 'pishop:saved_addresses:v1'

export function readStoredAddresses(
  storage: Pick<Storage, 'getItem'> | null | undefined,
): SavedAddress[] {
  if (!storage) return []
  try {
    const raw = storage.getItem(SAVED_ADDRESSES_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (a): a is SavedAddress =>
        Boolean(
          a &&
            typeof a.id === 'string' &&
            typeof a.address1 === 'string' &&
            typeof a.city === 'string' &&
            typeof a.zip === 'string',
        ),
    )
  } catch {
    return []
  }
}

export function writeStoredAddresses(
  storage: Pick<Storage, 'setItem'> | null | undefined,
  addresses: SavedAddress[],
): void {
  if (!storage) return
  try {
    storage.setItem(SAVED_ADDRESSES_STORAGE_KEY, JSON.stringify(addresses))
  } catch {
    // Ignore storage quota or privacy-mode errors.
  }
}

export function filterAddressesByKind(
  addresses: SavedAddress[],
  kind: 'SHIPPING' | 'BILLING',
): SavedAddress[] {
  return sortSavedAddresses(
    addresses.filter((a) => a.type === kind || a.type === 'BOTH'),
  )
}

export function getDefaultAddressForKind(
  addresses: SavedAddress[],
  kind: 'SHIPPING' | 'BILLING',
): SavedAddress | null {
  const matching = filterAddressesByKind(addresses, kind)
  if (matching.length === 0) return null
  return matching.find((a) => a.isDefault) ?? matching[0]
}

export function sortSavedAddresses(addresses: SavedAddress[]): SavedAddress[] {
  return [...addresses].sort((a, b) => {
    if (a.isDefault !== b.isDefault) return a.isDefault ? -1 : 1
    return (b.updatedAt || b.createdAt || '').localeCompare(a.updatedAt || a.createdAt || '')
  })
}

function norm(v?: string | null): string {
  return (v || '').trim().toLowerCase().replace(/\s+/g, ' ')
}

export function addressFingerprint(
  addr: Pick<
    SavedAddressInput,
    'type' | 'firstName' | 'lastName' | 'company' | 'taxId' | 'address1' | 'address2' | 'city' | 'province' | 'zip' | 'country'
  >,
): string {
  return [
    addr.type,
    norm(addr.firstName),
    norm(addr.lastName),
    norm(addr.company),
    norm(addr.taxId),
    norm(addr.address1),
    norm(addr.address2),
    norm(addr.city),
    norm(addr.province),
    norm(addr.zip),
    norm(addr.country || 'HU'),
  ].join('|')
}

export function hasMatchingSavedAddress(
  addresses: SavedAddress[],
  candidate: SavedAddressInput,
): boolean {
  const target = addressFingerprint(candidate)
  return addresses.some((existing) => addressFingerprint(existing) === target)
}

export function applyDefaultLocally(
  addresses: SavedAddress[],
  targetId: string,
  targetType: SavedAddressType,
): SavedAddress[] {
  return addresses.map((a) => {
    if (a.id === targetId) return { ...a, isDefault: true }
    if (a.type === targetType) return { ...a, isDefault: false }
    return a
  })
}

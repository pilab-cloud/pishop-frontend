import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import {
  applyDefaultLocally,
  filterAddressesByKind,
  getDefaultAddressForKind,
  hasMatchingSavedAddress,
  readStoredAddresses,
  writeStoredAddresses,
} from './addresses-helpers.ts'
import type { SavedAddress } from './client/types.ts'

const makeAddress = (overrides: Partial<SavedAddress> = {}): SavedAddress => ({
  id: 'addr-1',
  type: 'SHIPPING',
  isDefault: false,
  firstName: 'Anna',
  lastName: 'Kovacs',
  company: null,
  taxId: null,
  address1: 'Andrassy ut 1',
  address2: null,
  city: 'Budapest',
  province: 'Pest',
  country: 'HU',
  zip: '1061',
  phone: '+36301112222',
  createdAt: '2026-12-20T10:00:00Z',
  updatedAt: '2026-12-20T10:00:00Z',
  ...overrides,
})

describe('addresses-helpers', () => {
  it('filters shipping and billing addresses including BOTH', () => {
    const shipping = makeAddress({ id: 's1', type: 'SHIPPING', isDefault: true })
    const billing = makeAddress({
      id: 'b1',
      type: 'BILLING',
      company: 'PiLab Kft.',
      taxId: '12345678-2-42',
    })
    const both = makeAddress({ id: 'both1', type: 'BOTH' })

    const shipList = filterAddressesByKind([shipping, billing, both], 'SHIPPING')
    assert.deepEqual(
      shipList.map((a) => a.id),
      ['s1', 'both1'],
    )

    const billList = filterAddressesByKind([shipping, billing, both], 'BILLING')
    assert.deepEqual(
      billList.map((a) => a.id),
      ['b1', 'both1'],
    )
  })

  it('picks default address or falls back to first matching', () => {
    const a1 = makeAddress({ id: '1', type: 'BILLING', isDefault: false })
    const a2 = makeAddress({ id: '2', type: 'BILLING', isDefault: true })
    assert.equal(getDefaultAddressForKind([a1, a2], 'BILLING')?.id, '2')
    assert.equal(getDefaultAddressForKind([a1], 'BILLING')?.id, '1')
    assert.equal(getDefaultAddressForKind([a1], 'SHIPPING'), null)
  })

  it('detects duplicate addresses case-insensitively', () => {
    const existing = [
      makeAddress({
        type: 'BILLING',
        company: 'PiLab Kft.',
        taxId: '12345678-2-42',
        address1: 'Vaci ut 10',
      }),
    ]
    assert.equal(
      hasMatchingSavedAddress(existing, {
        type: 'BILLING',
        firstName: ' anna ',
        lastName: 'KOVACS',
        company: 'pilab kft.',
        taxId: '12345678-2-42',
        address1: 'vaci  ut 10',
        city: 'budapest',
        province: 'pest',
        zip: '1061',
        country: 'hu',
      }),
      true,
    )
    assert.equal(
      hasMatchingSavedAddress(existing, {
        type: 'BILLING',
        firstName: 'Anna',
        lastName: 'Kovacs',
        company: 'Other Kft.',
        taxId: '12345678-2-42',
        address1: 'Vaci ut 10',
        city: 'Budapest',
        province: 'Pest',
        zip: '1061',
        country: 'HU',
      }),
      false,
    )
  })

  it('toggles default only within the same address type', () => {
    const s1 = makeAddress({ id: 's1', type: 'SHIPPING', isDefault: true })
    const s2 = makeAddress({ id: 's2', type: 'SHIPPING', isDefault: false })
    const b1 = makeAddress({ id: 'b1', type: 'BILLING', isDefault: true })

    const updated = applyDefaultLocally([s1, s2, b1], 's2', 'SHIPPING')
    assert.equal(updated.find((a) => a.id === 's1')?.isDefault, false)
    assert.equal(updated.find((a) => a.id === 's2')?.isDefault, true)
    assert.equal(updated.find((a) => a.id === 'b1')?.isDefault, true)
  })

  it('reads and writes addresses safely to storage', () => {
    const bag = new Map<string, string>()
    const storage = {
      getItem: (k: string) => bag.get(k) ?? null,
      setItem: (k: string, v: string) => {
        bag.set(k, v)
      },
    }
    const items = [makeAddress({ id: 'x1' })]
    writeStoredAddresses(storage, items)
    assert.equal(readStoredAddresses(storage).length, 1)
    assert.equal(readStoredAddresses(storage)[0].id, 'x1')
  })
})

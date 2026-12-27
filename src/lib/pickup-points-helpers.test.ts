import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import type { SavedPickupPoint } from './foxpost.ts'
import {
  MAX_FAVORITE_PICKUP_POINTS,
  readStoredPickupPoints,
  removeFromFavoriteList,
  SAVED_PICKUP_POINTS_STORAGE_KEY,
  upsertFavoriteList,
  writeStoredPickupPoints,
} from './pickup-points-helpers.ts'

function makeMemoryStorage() {
  const map = new Map<string, string>()
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v)
    },
    dump: () => map,
  }
}

const makePoint = (id: string, name = `Point ${id}`): SavedPickupPoint => ({
  provider: 'foxpost',
  operatorId: id,
  name,
  address: `1051 Budapest, Street ${id}`,
  city: 'Budapest',
  zip: '1051',
  savedAt: '2026-12-27T00:00:00Z',
})

describe('pickup-points helpers', () => {
  it('reads and writes local storage safely', () => {
    const storage = makeMemoryStorage()
    const pt = makePoint('hu668')
    writeStoredPickupPoints(storage, { favorites: [pt], lastUsed: pt })

    assert.ok(storage.dump().has(SAVED_PICKUP_POINTS_STORAGE_KEY))
    const loaded = readStoredPickupPoints(storage)
    assert.equal(loaded.favorites.length, 1)
    assert.equal(loaded.favorites[0].operatorId, 'hu668')
    assert.equal(loaded.lastUsed?.operatorId, 'hu668')
  })

  it('deduplicates and caps favorite pickup points', () => {
    let favs: SavedPickupPoint[] = []
    for (let i = 0; i < 25; i++) {
      favs = upsertFavoriteList(favs, makePoint(`hu${i}`))
    }
    assert.equal(favs.length, MAX_FAVORITE_PICKUP_POINTS)
    assert.equal(favs[0].operatorId, 'hu24')

    favs = upsertFavoriteList(favs, makePoint('hu10', 'Renamed 10'))
    assert.equal(favs.length, MAX_FAVORITE_PICKUP_POINTS)
    assert.equal(favs[0].operatorId, 'hu10')
    assert.equal(favs[0].name, 'Renamed 10')
  })

  it('removes a favorite point by provider and operatorId', () => {
    const favs = [makePoint('hu668'), makePoint('40612')]
    const after = removeFromFavoriteList(favs, 'FOXPOST', 'hu668')
    assert.equal(after.length, 1)
    assert.equal(after[0].operatorId, '40612')
  })
})

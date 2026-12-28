'use client'

import { productToGaItem, track } from '@/lib/analytics'
import type { ProductLike } from '@/lib/analytics-mappers'
import { useConsentStore } from '@/lib/consent'
import { useEffect, useRef } from 'react'

const MAX_LIST_ITEMS = 24

/** Fires GA4 view_item_list once per unique list + item set when analytics consent is active. */
export function TrackItemList({
  listId,
  listName,
  products,
}: {
  listId: string
  listName: string
  products: ProductLike[]
}) {
  const analytics = useConsentStore((s) => s.choice?.analytics === true)
  const trackedKeyRef = useRef<string | null>(null)

  const capped = products.slice(0, MAX_LIST_ITEMS)
  const itemKey = `${listId}:${capped.map((p) => p.id).join(',')}`

  useEffect(() => {
    if (!analytics) {
      trackedKeyRef.current = null
      return
    }
    if (capped.length === 0) return
    if (trackedKeyRef.current === itemKey) return
    trackedKeyRef.current = itemKey

    track({
      name: 'view_item_list',
      params: {
        item_list_id: listId,
        item_list_name: listName,
        items: capped.map((product, index) =>
          productToGaItem(product, { index, listId, listName }),
        ),
      },
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [analytics, itemKey, listId, listName])

  return null
}

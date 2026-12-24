'use client'

import { useRowLabel } from '@payloadcms/ui'
import { useEffect, useState } from 'react'

import { loaderFor } from './loaders'
import type { PickerOption } from './options'

type Row = { productId?: string; product?: string; overrideTitle?: string; title?: string }

/** Array row title for product rows: "1  [thumb] Product name  €199". */
export const ProductRowLabel: React.FC = () => {
  const { data, rowNumber } = useRowLabel<Row>()
  const id = data?.productId ?? data?.product
  const [option, setOption] = useState<PickerOption | null>(null)

  useEffect(() => {
    if (!id) return
    let cancelled = false
    loaderFor('product')
      .resolve([id])
      .then((rows) => !cancelled && setOption(rows[0] ?? null))
      .catch(() => !cancelled && setOption(null))

    return () => {
      cancelled = true
    }
  }, [id])

  const shown = option && option.value === id ? option : null
  const title = data?.overrideTitle || shown?.title || (id ? 'Loading…' : 'Choose a product')

  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
      <span style={{ opacity: 0.6 }}>{(rowNumber ?? 0) + 1}.</span>
      {shown?.imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element -- admin-only thumbnail from an external catalog host
        <img src={shown.imageUrl} alt="" width={24} height={24} style={{ objectFit: 'cover', borderRadius: 3 }} />
      )}
      <span>{title}</span>
      {shown?.subtitle && <span style={{ opacity: 0.6, fontSize: '0.85em' }}>{shown.subtitle}</span>}
    </span>
  )
}

export default ProductRowLabel

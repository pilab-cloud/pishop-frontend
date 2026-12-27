'use client'

import { QuantitySelector as Headless } from '@pishop/headless/quantity-selector'
import { Minus, Plus } from 'lucide-react'
import { type FC } from 'react'
import { useTranslation } from 'react-i18next'

type QuantitySelectorProps = {
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
  disabled?: boolean
}

/** Default-theme light-surface skin over the headless QuantitySelector primitive. */
export const QuantitySelector: FC<QuantitySelectorProps> = ({
  value,
  onChange,
  min = 1,
  max = Number.POSITIVE_INFINITY,
  disabled = false,
}) => {
  const { t } = useTranslation('catalog')

  return (
    <Headless.Root
      value={value}
      onValueChange={onChange}
      min={min}
      max={max}
      aria-label={t('product.quantity')}
      className="inline-flex h-12 shrink-0 items-center border border-input bg-background"
    >
      <Headless.Decrement
        aria-label={t('product.decreaseQty')}
        disabled={disabled || value <= min}
        className="flex size-11 items-center justify-center text-foreground transition-colors duration-150 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-40"
      >
        <Minus className="size-4" aria-hidden="true" />
      </Headless.Decrement>
      <div className="flex h-full w-11 items-center justify-center border-x border-border bg-background text-foreground">
        <Headless.Value className="font-heading text-sm font-bold" />
      </div>
      <Headless.Increment
        aria-label={t('product.increaseQty')}
        disabled={disabled || value >= max}
        className="flex size-11 items-center justify-center text-foreground transition-colors duration-150 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-40"
      >
        <Plus className="size-4" aria-hidden="true" />
      </Headless.Increment>
    </Headless.Root>
  )
}

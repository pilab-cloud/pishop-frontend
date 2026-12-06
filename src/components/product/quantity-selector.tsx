'use client'

import { QuantitySelector as Headless } from '@pishop/headless/quantity-selector'
import { ChevronDown, ChevronUp } from 'lucide-react'
import { FC } from 'react'

type QuantitySelectorProps = {
  value: number
  onChange: (value: number) => void
}

/** Default-theme skin over the headless QuantitySelector primitive. */
export const QuantitySelector: FC<QuantitySelectorProps> = ({ value, onChange }) => (
  <Headless.Root
    value={value}
    onValueChange={onChange}
    className="flex items-center border border-white/20 bg-white/10"
  >
    <Headless.Decrement className="flex h-10 w-10 items-center justify-center text-white hover:bg-white/10 disabled:opacity-50">
      <ChevronDown className="h-4 w-4" />
    </Headless.Decrement>
    <div className="flex h-10 w-12 items-center justify-center bg-white text-foreground">
      <Headless.Value className="text-sm font-medium" />
    </div>
    <Headless.Increment className="flex h-10 w-10 items-center justify-center text-white hover:bg-white/10 disabled:opacity-50">
      <ChevronUp className="h-4 w-4" />
    </Headless.Increment>
  </Headless.Root>
)

'use client'

import { Slot } from '@radix-ui/react-slot'
import * as React from 'react'

type Ctx = {
  value: number
  min: number
  max: number
  set: (next: number) => void
}

const QuantityContext = React.createContext<Ctx | null>(null)

function useQuantity() {
  const ctx = React.useContext(QuantityContext)
  if (!ctx)
    throw new Error('QuantitySelector parts must be rendered inside <QuantitySelector.Root>')
  return ctx
}

type AsChild = { asChild?: boolean }

function Root({
  value,
  onValueChange,
  min = 1,
  max = Number.POSITIVE_INFINITY,
  asChild,
  ...props
}: Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange'> &
  AsChild & { value: number; onValueChange: (value: number) => void; min?: number; max?: number }) {
  const set = React.useCallback(
    (next: number) => onValueChange(Math.min(max, Math.max(min, next))),
    [onValueChange, min, max],
  )
  const ctx = React.useMemo(() => ({ value, min, max, set }), [value, min, max, set])
  const Comp = asChild ? Slot : 'div'
  return (
    <QuantityContext.Provider value={ctx}>
      <Comp role="group" aria-label="Quantity" {...props} />
    </QuantityContext.Provider>
  )
}

function Decrement({ asChild, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & AsChild) {
  const { value, min, set } = useQuantity()
  const Comp = asChild ? Slot : 'button'
  return (
    <Comp
      type="button"
      aria-label="Decrease quantity"
      disabled={value <= min}
      onClick={() => set(value - 1)}
      {...props}
    />
  )
}

function Increment({ asChild, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & AsChild) {
  const { value, max, set } = useQuantity()
  const Comp = asChild ? Slot : 'button'
  return (
    <Comp
      type="button"
      aria-label="Increase quantity"
      disabled={value >= max}
      onClick={() => set(value + 1)}
      {...props}
    />
  )
}

function Value({ asChild, ...props }: React.HTMLAttributes<HTMLElement> & AsChild) {
  const { value } = useQuantity()
  const Comp = asChild ? Slot : 'span'
  return (
    <Comp aria-live="polite" {...props}>
      {props.children ?? value}
    </Comp>
  )
}

export const QuantitySelector = { Root, Decrement, Increment, Value }

'use client'

import { Slot } from '@radix-ui/react-slot'
import * as React from 'react'

type Props = Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onClick' | 'onChange'> & {
  asChild?: boolean
  /** Controlled state; the storefront decides where it lives (local, server-synced, ...). */
  active: boolean
  onActiveChange: (active: boolean) => void
}

/** Toggle button exposing `aria-pressed` and `data-state="active|inactive"`. */
const WishlistToggle = React.forwardRef<HTMLButtonElement, Props>(function WishlistToggle(
  { asChild, active, onActiveChange, ...props },
  ref,
) {
  const Comp = asChild ? Slot : 'button'
  return (
    <Comp
      ref={ref}
      type="button"
      aria-pressed={active}
      data-state={active ? 'active' : 'inactive'}
      onClick={() => onActiveChange(!active)}
      {...props}
    />
  )
})

export { WishlistToggle }

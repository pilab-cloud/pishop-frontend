'use client'

import { Slot } from '@radix-ui/react-slot'
import * as React from 'react'
import { defaultFormatMoney } from '../format'
import type { HeadlessCartItem } from '../types'

type Ctx = {
  item: HeadlessCartItem
  pending: boolean
  remove: () => void
  setQuantity: (quantity: number) => void
}

const CartLineContext = React.createContext<Ctx | null>(null)

export function useCartLine<I extends HeadlessCartItem = HeadlessCartItem>() {
  const ctx = React.useContext(CartLineContext)
  if (!ctx) throw new Error('CartLine parts must be rendered inside <CartLine.Root>')
  return ctx as Omit<Ctx, 'item'> & { item: I }
}

type AsChild = { asChild?: boolean }

/**
 * One cart line. Mutations are injected (`onRemove`, `onQuantityChange`) so the primitive
 * works with any cart backend; set `pending` while a mutation is in flight.
 */
function Root<I extends HeadlessCartItem>({
  item,
  onRemove,
  onQuantityChange,
  pending = false,
  asChild,
  ...props
}: React.HTMLAttributes<HTMLElement> &
  AsChild & {
    item: I
    onRemove: (item: I) => void
    onQuantityChange: (item: I, quantity: number) => void
    pending?: boolean
  }) {
  const ctx = React.useMemo<Ctx>(
    () => ({
      item,
      pending,
      remove: () => onRemove(item),
      setQuantity: (quantity) => onQuantityChange(item, quantity),
    }),
    [item, pending, onRemove, onQuantityChange],
  )
  const Comp = asChild ? Slot : 'li'
  return (
    <CartLineContext.Provider value={ctx}>
      <Comp data-state={pending ? 'pending' : 'idle'} aria-busy={pending} {...props} />
    </CartLineContext.Provider>
  )
}

/** Renders nothing when the product has no image. */
function Image({
  children,
}: {
  children: (image: { url: string; alt: string }) => React.ReactNode
}) {
  const { item } = useCartLine()
  const first = item.product.images?.[0]
  if (!first) return null
  return <>{children({ url: first.url, alt: first.altText || item.product.name })}</>
}

function Title({ asChild, ...props }: React.HTMLAttributes<HTMLElement> & AsChild) {
  const { item } = useCartLine()
  const Comp = asChild ? Slot : 'span'
  return <Comp {...props}>{props.children ?? item.product.name}</Comp>
}

function Description({ asChild, ...props }: React.HTMLAttributes<HTMLElement> & AsChild) {
  const { item } = useCartLine()
  const text = item.product.shortDescription
  const Comp = asChild ? Slot : 'p'
  if (!text) return null
  return <Comp {...props}>{props.children ?? text}</Comp>
}

function Price({
  asChild,
  locale,
  format = defaultFormatMoney,
  ...props
}: React.HTMLAttributes<HTMLElement> &
  AsChild & {
    locale?: string
    format?: (amount: number, currency?: string, locale?: string) => string
  }) {
  const { item } = useCartLine()
  const Comp = asChild ? Slot : 'span'
  return (
    <Comp suppressHydrationWarning {...props}>
      {props.children ?? format(item.totalPrice.amount, item.totalPrice.currencyCode, locale)}
    </Comp>
  )
}

function Quantity({ asChild, ...props }: React.HTMLAttributes<HTMLElement> & AsChild) {
  const { item } = useCartLine()
  const Comp = asChild ? Slot : 'span'
  return <Comp {...props}>{props.children ?? item.quantity}</Comp>
}

type ButtonProps = Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onClick'> & AsChild

const Remove = React.forwardRef<HTMLButtonElement, ButtonProps>(function Remove(
  { asChild, disabled, ...props },
  ref,
) {
  const { remove, pending } = useCartLine()
  const Comp = asChild ? Slot : 'button'
  return <Comp ref={ref} type="button" disabled={disabled || pending} onClick={remove} {...props} />
})

/** `step` is typically +1 / -1; quantity never goes below 0 (0 means "remove" to the adapter). */
const QuantityStep = React.forwardRef<HTMLButtonElement, ButtonProps & { step: number }>(
  function QuantityStep({ asChild, disabled, step, ...props }, ref) {
    const { item, setQuantity, pending } = useCartLine()
    const next = item.quantity + step
    const Comp = asChild ? Slot : 'button'
    return (
      <Comp
        ref={ref}
        type="button"
        disabled={disabled || pending || next < 0}
        onClick={() => setQuantity(next)}
        {...props}
      />
    )
  },
)

export const CartLine = { Root, Image, Title, Description, Price, Quantity, Remove, QuantityStep }

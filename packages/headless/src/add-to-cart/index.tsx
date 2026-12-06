'use client'

import { Slot } from '@radix-ui/react-slot'
import * as React from 'react'
import type { HeadlessProduct } from '../types'

type Status = 'idle' | 'pending' | 'unavailable'

type Ctx = {
  status: Status
  error: string | null
  add: () => void
}

const AddToCartContext = React.createContext<Ctx | null>(null)

function useAddToCart() {
  const ctx = React.useContext(AddToCartContext)
  if (!ctx) throw new Error('AddToCart parts must be rendered inside <AddToCart.Root>')
  return ctx
}

export type AddToCartRootProps<P extends HeadlessProduct = HeadlessProduct> = {
  product: P
  quantity?: number
  variantId?: string
  /** Cart adapter supplied by the storefront (store, GraphQL mutation, ...). */
  addToCart: (product: P, quantity: number, variantId?: string) => Promise<void>
  isLoading?: boolean
  error?: string | null
  onSuccess?: (product: P) => void
  onError?: (error: unknown, product: P) => void
  children: React.ReactNode
}

/** Owns the add-to-cart behaviour; renders no DOM of its own. */
function Root<P extends HeadlessProduct>({
  product,
  quantity = 1,
  variantId,
  addToCart,
  isLoading = false,
  error: storeError = null,
  onSuccess,
  onError,
  children,
}: AddToCartRootProps<P>) {
  const [isPending, startTransition] = React.useTransition()

  const add = React.useCallback(() => {
    if (!product.isActive) return
    startTransition(async () => {
      try {
        await addToCart(product, quantity, variantId)
        onSuccess?.(product)
      } catch (err) {
        onError?.(err, product)
      }
    })
  }, [addToCart, product, quantity, variantId, onSuccess, onError])

  const status: Status = !product.isActive
    ? 'unavailable'
    : isPending || isLoading
      ? 'pending'
      : 'idle'
  const value = React.useMemo(() => ({ status, error: storeError, add }), [status, storeError, add])

  return <AddToCartContext.Provider value={value}>{children}</AddToCartContext.Provider>
}

type TriggerProps = Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onClick'> & {
  asChild?: boolean
}

/** Button exposing `data-state="idle|pending|unavailable"` for theme styling. */
const Trigger = React.forwardRef<HTMLButtonElement, TriggerProps>(function Trigger(
  { asChild, disabled, ...props },
  ref,
) {
  const { status, add } = useAddToCart()
  const Comp = asChild ? Slot : 'button'
  return (
    <Comp
      ref={ref}
      type="button"
      data-state={status}
      aria-busy={status === 'pending'}
      disabled={disabled || status !== 'idle'}
      onClick={add}
      {...props}
    />
  )
})

/** Visually-neutral live region for screen readers. */
function Status({ asChild, ...props }: React.HTMLAttributes<HTMLElement> & { asChild?: boolean }) {
  const { error } = useAddToCart()
  const Comp = asChild ? Slot : 'p'
  if (!error) return null
  return (
    <Comp role="status" aria-live="polite" {...props}>
      {props.children ?? error}
    </Comp>
  )
}

export const AddToCart = { Root, Trigger, Status }
export { useAddToCart }

'use client'

import { Slot } from '@radix-ui/react-slot'
import * as React from 'react'

export type StarState = 'full' | 'half' | 'empty'

type Ctx = { value: number; max: number }

const RatingContext = React.createContext<Ctx | null>(null)

function useRating() {
  const ctx = React.useContext(RatingContext)
  if (!ctx) throw new Error('Rating parts must be rendered inside <Rating.Root>')
  return ctx
}

type AsChild = { asChild?: boolean }

/** Read-only rating; `label` is the pre-translated accessible name, e.g. "4.5 out of 5". */
function Root({
  value,
  max = 5,
  label,
  asChild,
  ...props
}: React.HTMLAttributes<HTMLElement> & AsChild & { value: number; max?: number; label?: string }) {
  const clamped = Math.min(max, Math.max(0, value))
  const ctx = React.useMemo(() => ({ value: clamped, max }), [clamped, max])
  const Comp = asChild ? Slot : 'div'
  return (
    <RatingContext.Provider value={ctx}>
      <Comp role="img" aria-label={label ?? `${clamped}/${max}`} data-value={clamped} {...props} />
    </RatingContext.Provider>
  )
}

/** Renders `children` once per star with its `full | half | empty` state. */
function Stars({
  children,
}: {
  children: (star: { index: number; state: StarState }) => React.ReactNode
}) {
  const { value, max } = useRating()
  const full = Math.floor(value)
  const half = value % 1 >= 0.5
  return (
    <>
      {Array.from({ length: max }, (_, index) => {
        const state: StarState = index < full ? 'full' : index === full && half ? 'half' : 'empty'
        return <React.Fragment key={index}>{children({ index, state })}</React.Fragment>
      })}
    </>
  )
}

export const Rating = { Root, Stars }

'use client'

import { Slot } from '@radix-ui/react-slot'
import * as React from 'react'
import { defaultFormatMoney } from '../format'
import type { HeadlessCartTotals, HeadlessMoney } from '../types'

export type SummaryKind = 'subtotal' | 'tax' | 'shipping' | 'discount' | 'total'

const SummaryContext = React.createContext<HeadlessCartTotals | null>(null)
const LineContext = React.createContext<{ kind: SummaryKind; money: HeadlessMoney | null } | null>(
  null,
)

function useLine() {
  const ctx = React.useContext(LineContext)
  if (!ctx) throw new Error('CartSummary.Label/Value must be rendered inside <CartSummary.Line>')
  return ctx
}

type AsChild = { asChild?: boolean }

function Root({
  totals,
  asChild,
  ...props
}: React.HTMLAttributes<HTMLElement> &
  AsChild & { totals: HeadlessCartTotals | null | undefined }) {
  const Comp = asChild ? Slot : 'div'
  return (
    <SummaryContext.Provider value={totals ?? {}}>
      <Comp data-empty={!totals || !totals.itemCount} {...props} />
    </SummaryContext.Provider>
  )
}

/**
 * One totals row. Renders nothing when the amount is absent, unless `always` is set
 * (e.g. shipping "calculated at checkout"). `data-empty` is true for zero/missing amounts.
 */
function Line({
  kind,
  always = false,
  asChild,
  ...props
}: React.HTMLAttributes<HTMLElement> & AsChild & { kind: SummaryKind; always?: boolean }) {
  const totals = React.useContext(SummaryContext)
  if (!totals) throw new Error('CartSummary.Line must be rendered inside <CartSummary.Root>')
  const money = totals[kind] ?? null
  const ctx = React.useMemo(() => ({ kind, money }), [kind, money])
  if (!money && !always) return null
  const Comp = asChild ? Slot : 'div'
  return (
    <LineContext.Provider value={ctx}>
      <Comp data-kind={kind} data-empty={!money?.amount} {...props} />
    </LineContext.Provider>
  )
}

function Label({ asChild, ...props }: React.HTMLAttributes<HTMLElement> & AsChild) {
  const Comp = asChild ? Slot : 'p'
  return <Comp {...props} />
}

function Value({
  asChild,
  locale,
  format = defaultFormatMoney,
  fallback,
  ...props
}: React.HTMLAttributes<HTMLElement> &
  AsChild & {
    locale?: string
    format?: (amount: number, currency?: string, locale?: string) => string
    /** Rendered instead of a price when the amount is missing or zero (e.g. "Calculated at checkout"). */
    fallback?: React.ReactNode
  }) {
  const { money } = useLine()
  const Comp = asChild ? Slot : 'p'
  const content =
    money?.amount || !fallback
      ? money
        ? format(money.amount, money.currencyCode, locale)
        : null
      : fallback
  return (
    <Comp suppressHydrationWarning {...props}>
      {props.children ?? content}
    </Comp>
  )
}

export const CartSummary = { Root, Line, Label, Value }

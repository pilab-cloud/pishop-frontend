'use client'

import { Slot } from '@radix-ui/react-slot'
import * as React from 'react'
import type { HeadlessFacet } from '../types'

type Ctx = {
  facet: HeadlessFacet
  selected: string[]
  toggle: (value: string) => void
  clear: () => void
}

const FacetContext = React.createContext<Ctx | null>(null)

function useFacet() {
  const ctx = React.useContext(FacetContext)
  if (!ctx) throw new Error('FilterFacet parts must be rendered inside <FilterFacet.Root>')
  return ctx
}

type AsChild = { asChild?: boolean }

/** Multi-select facet; `selected` is controlled by the caller (URL, store, ...). */
function Root({
  facet,
  selected,
  onSelectedChange,
  asChild,
  ...props
}: Omit<React.HTMLAttributes<HTMLElement>, 'onChange'> &
  AsChild & {
    facet: HeadlessFacet
    selected: string[]
    onSelectedChange: (selected: string[]) => void
  }) {
  const ctx = React.useMemo<Ctx>(
    () => ({
      facet,
      selected,
      toggle: (value) =>
        onSelectedChange(
          selected.includes(value) ? selected.filter((v) => v !== value) : [...selected, value],
        ),
      clear: () => onSelectedChange([]),
    }),
    [facet, selected, onSelectedChange],
  )
  const Comp = asChild ? Slot : 'fieldset'
  return (
    <FacetContext.Provider value={ctx}>
      <Comp data-facet={facet.name} data-active={selected.length > 0} {...props} />
    </FacetContext.Provider>
  )
}

function Label({ asChild, ...props }: React.HTMLAttributes<HTMLElement> & AsChild) {
  const { facet } = useFacet()
  const Comp = asChild ? Slot : 'legend'
  return <Comp {...props}>{props.children ?? facet.label ?? facet.name}</Comp>
}

/** Renders `children` once per value; the option is hidden-friendly via `count === 0`. */
function Options({
  children,
}: {
  children: (option: {
    value: string
    label: string
    count?: number
    selected: boolean
    toggle: () => void
  }) => React.ReactNode
}) {
  const { facet, selected, toggle } = useFacet()
  return (
    <>
      {facet.values.map((v) => (
        <React.Fragment key={v.value}>
          {children({
            value: v.value,
            label: v.label ?? v.value,
            count: v.count,
            selected: selected.includes(v.value),
            toggle: () => toggle(v.value),
          })}
        </React.Fragment>
      ))}
    </>
  )
}

const Clear = React.forwardRef<
  HTMLButtonElement,
  Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onClick'> & AsChild
>(function Clear({ asChild, disabled, ...props }, ref) {
  const { selected, clear } = useFacet()
  const Comp = asChild ? Slot : 'button'
  return (
    <Comp
      ref={ref}
      type="button"
      disabled={disabled || selected.length === 0}
      onClick={clear}
      {...props}
    />
  )
})

export const FilterFacet = { Root, Label, Options, Clear }

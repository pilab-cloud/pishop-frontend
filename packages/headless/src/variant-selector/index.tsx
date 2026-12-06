'use client'

import { Slot } from '@radix-ui/react-slot'
import * as React from 'react'
import type { HeadlessOptionGroup, HeadlessProductVariant } from '../types'

type Selection = Record<string, string>

type RootCtx = {
  groups: { name: string; values: string[] }[]
  selection: Selection
  isAvailable: (name: string, value: string) => boolean
  select: (name: string, value: string) => void
}

const RootContext = React.createContext<RootCtx | null>(null)
const GroupContext = React.createContext<string | null>(null)

function useRoot() {
  const ctx = React.useContext(RootContext)
  if (!ctx) throw new Error('VariantSelector parts must be rendered inside <VariantSelector.Root>')
  return ctx
}

type AsChild = { asChild?: boolean }

/**
 * Option names are matched case-insensitively and exposed lower-cased.
 * `selection` is controlled by the caller (URL, store, ...).
 */
function Root({
  options,
  variants,
  selection,
  onSelect,
  children,
}: {
  options: HeadlessOptionGroup[]
  variants: HeadlessProductVariant[]
  selection: Selection
  onSelect: (name: string, value: string) => void
  children: React.ReactNode
}) {
  const ctx = React.useMemo<RootCtx>(() => {
    const groups = options.map((option) => {
      const name = option.name.toLowerCase()
      const values: string[] = []
      for (const variant of variants) {
        const match = variant.options.find((o) => o.name.toLowerCase() === name)
        if (match && !values.includes(match.value)) values.push(match.value)
      }
      return { name, values }
    })
    return {
      groups,
      selection,
      select: onSelect,
      isAvailable: (name, value) =>
        variants.some(
          (variant) =>
            variant.isActive &&
            variant.options.some((o) => o.name.toLowerCase() === name && o.value === value),
        ),
    }
  }, [options, variants, selection, onSelect])

  return <RootContext.Provider value={ctx}>{children}</RootContext.Provider>
}

/** Renders `children` once per option group (e.g. "color", "size"). */
function Groups({
  children,
}: {
  children: (group: { name: string; values: string[] }) => React.ReactNode
}) {
  const { groups } = useRoot()
  return (
    <>
      {groups.map((group) => (
        <GroupContext.Provider key={group.name} value={group.name}>
          {children(group)}
        </GroupContext.Provider>
      ))}
    </>
  )
}

function Group({ asChild, ...props }: React.HTMLAttributes<HTMLElement> & AsChild) {
  const name = React.useContext(GroupContext)
  const Comp = asChild ? Slot : 'div'
  return (
    <Comp
      role="radiogroup"
      aria-label={name ?? undefined}
      data-option={name ?? undefined}
      {...props}
    />
  )
}

/** `data-state` is `selected | available | unavailable`. */
function Option({
  value,
  asChild,
  ...props
}: Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'value'> & AsChild & { value: string }) {
  const name = React.useContext(GroupContext)
  const { selection, isAvailable, select } = useRoot()
  if (!name)
    throw new Error('<VariantSelector.Option> must be rendered inside <VariantSelector.Groups>')

  const available = isAvailable(name, value)
  const selected = selection[name] === value
  const Comp = asChild ? Slot : 'button'
  return (
    <Comp
      type="button"
      role="radio"
      aria-checked={selected}
      aria-disabled={!available}
      disabled={!available}
      data-state={selected ? 'selected' : available ? 'available' : 'unavailable'}
      onClick={() => select(name, value)}
      {...props}
    />
  )
}

export const VariantSelector = { Root, Groups, Group, Option }

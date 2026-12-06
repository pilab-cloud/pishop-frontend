'use client'

import * as React from 'react'
import type { HeadlessCategoryNode } from '../types'

export type MegaMenuItem<N extends HeadlessCategoryNode> = {
  node: N
  /** Leaf categories render as plain links, the rest as a panel. */
  hasChildren: boolean
  /** Children split into balanced columns for the panel layout. */
  columns: N[][]
}

type Ctx = { visible: MegaMenuItem<any>[]; overflow: HeadlessCategoryNode[] }

const MegaMenuContext = React.createContext<Ctx | null>(null)

function useMegaMenuContext() {
  const ctx = React.useContext(MegaMenuContext)
  if (!ctx) throw new Error('MegaMenu parts must be rendered inside <MegaMenu.Root>')
  return ctx
}

/** Splits `items` into at most `maxColumns` consecutive, evenly sized columns. */
export function groupIntoColumns<T>(items: T[], maxColumns = 4): T[][] {
  const columns: T[][] = []
  const perColumn = Math.ceil(items.length / maxColumns)
  if (perColumn === 0) return columns
  for (let i = 0; i < items.length; i += perColumn) columns.push(items.slice(i, i + perColumn))
  return columns
}

/**
 * Pure navigation logic: ranks top-level categories by product count, keeps `maxVisible`
 * inline and collapses the rest into `overflow`. Rendering (Radix NavigationMenu, drawer, ...)
 * is entirely up to the skin.
 */
function Root<N extends HeadlessCategoryNode>({
  tree,
  maxVisible = 6,
  maxColumns = 4,
  children,
}: {
  tree: N[]
  maxVisible?: number
  maxColumns?: number
  children: React.ReactNode
}) {
  const ctx = React.useMemo<Ctx>(() => {
    const ranked = [...tree].sort((a, b) => (b.productCount ?? 0) - (a.productCount ?? 0))
    return {
      visible: ranked.slice(0, maxVisible).map((node) => ({
        node,
        hasChildren: !!node.children?.length,
        columns: groupIntoColumns((node.children ?? []) as N[], maxColumns),
      })),
      overflow: ranked.slice(maxVisible),
    }
  }, [tree, maxVisible, maxColumns])
  return <MegaMenuContext.Provider value={ctx}>{children}</MegaMenuContext.Provider>
}

/** Renders `children` once per inline top-level entry. */
function Items<N extends HeadlessCategoryNode = HeadlessCategoryNode>({
  children,
}: {
  children: (item: MegaMenuItem<N>) => React.ReactNode
}) {
  const { visible } = useMegaMenuContext()
  return (
    <>
      {(visible as MegaMenuItem<N>[]).map((item) => (
        <React.Fragment key={item.node.category.id}>{children(item)}</React.Fragment>
      ))}
    </>
  )
}

/** Renders nothing when everything fits inline; otherwise passes the collapsed entries. */
function Overflow<N extends HeadlessCategoryNode = HeadlessCategoryNode>({
  children,
}: {
  children: (overflow: N[]) => React.ReactNode
}) {
  const { overflow } = useMegaMenuContext()
  if (overflow.length === 0) return null
  return <>{children(overflow as N[])}</>
}

export const MegaMenu = { Root, Items, Overflow }

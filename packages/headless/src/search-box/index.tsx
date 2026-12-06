'use client'

import { Slot } from '@radix-ui/react-slot'
import * as React from 'react'

type Ctx = { value: string; setValue: (value: string) => void }

const SearchContext = React.createContext<Ctx | null>(null)

function useSearchBox() {
  const ctx = React.useContext(SearchContext)
  if (!ctx) throw new Error('SearchBox parts must be rendered inside <SearchBox.Root>')
  return ctx
}

type AsChild = { asChild?: boolean }

/** Controlled search form; `onSearch` receives the trimmed query. Routing stays in the skin. */
function Root({
  value,
  onValueChange,
  onSearch,
  asChild,
  ...props
}: Omit<React.FormHTMLAttributes<HTMLFormElement>, 'onSubmit'> &
  AsChild & {
    value: string
    onValueChange: (value: string) => void
    onSearch: (query: string) => void
  }) {
  const ctx = React.useMemo(() => ({ value, setValue: onValueChange }), [value, onValueChange])
  const Comp = asChild ? Slot : 'form'
  return (
    <SearchContext.Provider value={ctx}>
      <Comp
        role="search"
        onSubmit={(e: React.FormEvent) => {
          e.preventDefault()
          onSearch(value.trim())
        }}
        {...props}
      />
    </SearchContext.Provider>
  )
}

const Input = React.forwardRef<
  HTMLInputElement,
  Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'> & AsChild
>(function Input({ asChild, ...props }, ref) {
  const { value, setValue } = useSearchBox()
  const Comp = asChild ? Slot : 'input'
  return (
    <Comp
      ref={ref}
      type="search"
      value={value}
      onChange={(e: React.ChangeEvent<HTMLInputElement>) => setValue(e.target.value)}
      {...props}
    />
  )
})

function Submit({ asChild, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & AsChild) {
  const Comp = asChild ? Slot : 'button'
  return <Comp type="submit" {...props} />
}

export const SearchBox = { Root, Input, Submit }
export { useSearchBox }

'use client'

import { useRouter } from 'next/navigation'
import React, {
  createContext,
  startTransition,
  useContext,
  useEffect,
  useMemo,
  useOptimistic,
  useState,
} from 'react'

type ProductState = {
  [key: string]: string
} & {
  image?: string
}

type ProductContextType = {
  state: ProductState
  updateOption: (name: string, value: string) => ProductState
  updateImage: (index: string) => ProductState
}

const ProductContext = createContext<ProductContextType | undefined>(undefined)

function readSearchParams(): ProductState {
  if (typeof window === 'undefined') return {}
  const params: ProductState = {}
  for (const [key, value] of new URLSearchParams(window.location.search).entries()) {
    params[key] = value
  }
  return params
}

/**
 * Provides the product context to the children components.
 * Reads URL query params on the client without `useSearchParams()` so product
 * pages can be statically generated and ISR-cached with full HTML.
 * @returns ProductProvider
 */
export function ProductProvider({ children }: { children: React.ReactNode }) {
  const [urlState, setUrlState] = useState<ProductState>({})

  useEffect(() => {
    const sync = () => setUrlState(readSearchParams())
    sync()
    window.addEventListener('popstate', sync)
    return () => window.removeEventListener('popstate', sync)
  }, [])

  const [state, setOptimisticState] = useOptimistic(
    urlState,
    (prevState: ProductState, update: ProductState) => ({
      ...prevState,
      ...update,
    }),
  )

  const updateOption = (name: string, value: string) => {
    const newState = { [name]: value }
    startTransition(() => {
      setUrlState((prev) => ({ ...prev, ...newState }))
      setOptimisticState(newState)
    })
    return { ...state, ...newState }
  }

  const updateImage = (index: string) => {
    const newState = { image: index }
    startTransition(() => {
      setUrlState((prev) => ({ ...prev, ...newState }))
      setOptimisticState(newState)
    })
    return { ...state, ...newState }
  }

  const value = useMemo(
    () => ({
      state,
      updateOption,
      updateImage,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state],
  )

  return <ProductContext.Provider value={value}>{children}</ProductContext.Provider>
}

/**
 * Returns the product context. This is used to update the product state and
 * get the current state, and update the URL with the new state.
 * @returns ProductContextType
 */
export function useProduct() {
  const context = useContext(ProductContext)
  if (context === undefined) {
    throw new Error('useProduct must be used within a ProductProvider')
  }
  return context
}

/**
 * Updates the URL with the new state.
 * @returns (state: ProductState) => void
 */
export function useUpdateURL() {
  const router = useRouter()

  return (state: ProductState) => {
    const newParams = new URLSearchParams(window.location.search)
    Object.entries(state).forEach(([key, value]) => {
      newParams.set(key, value)
    })
    router.push(`?${newParams.toString()}`, { scroll: false })
  }
}

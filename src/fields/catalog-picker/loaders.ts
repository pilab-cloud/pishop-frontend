import { client } from '@/lib/client'

import {
  type PickerOption,
  categoriesToOptions,
  collectionToOption,
  filterOptions,
  productToOption,
} from './options'

export type PickerKind = 'product' | 'category' | 'collection'

const PRODUCT_PAGE = 20
const CATALOG_LIMIT = 500

export interface PickerLoader {
  search: (query: string) => Promise<PickerOption[]>
  resolve: (values: string[]) => Promise<PickerOption[]>
}

/** Small lists (categories, collections) are fetched once and filtered locally. */
function memoizedList(fetchAll: () => Promise<PickerOption[]>) {
  let cache: Promise<PickerOption[]> | null = null

  return () => {
    if (!cache) {
      cache = fetchAll().catch((error) => {
        cache = null // do not keep a failure around; the Retry button must refetch
        throw error
      })
    }

    return cache
  }
}

const allCategories = memoizedList(async () => {
  const categories = await client.getCategories({ limit: CATALOG_LIMIT, page: 1 })

  return categoriesToOptions(categories)
})

const allCollections = memoizedList(async () => {
  const collections = await client.getCollections({ limit: CATALOG_LIMIT, page: 1 })

  return collections.map(collectionToOption)
})

function listLoader(getAll: () => Promise<PickerOption[]>): PickerLoader {
  return {
    search: async (query) => filterOptions(await getAll(), query),
    resolve: async (values) => {
      const wanted = new Set(values)

      return (await getAll()).filter((option) => wanted.has(option.value))
    },
  }
}

const PRODUCT_TTL_MS = 60_000
const productCache = new Map<string, { at: number; option: PickerOption | null }>()

async function resolveProduct(value: string): Promise<PickerOption | null> {
  const hit = productCache.get(value)
  if (hit && Date.now() - hit.at < PRODUCT_TTL_MS) return hit.option

  const product = await client.getProduct(value)
  const option = product ? { ...productToOption(product), value } : null
  productCache.set(value, { at: Date.now(), option })

  return option
}

const productLoader: PickerLoader = {
  search: async (query) => {
    if (!query) {
      return (await client.getProducts({ limit: PRODUCT_PAGE, page: 1 })).map(productToOption)
    }
    const { products } = await client.searchProducts({ query, pagination: { limit: PRODUCT_PAGE, page: 1 } })

    return products.map(productToOption)
  },
  resolve: async (values) => {
    const options = await Promise.all(values.map(resolveProduct))

    return options.filter((option): option is PickerOption => option !== null)
  },
}

const loaders: Record<PickerKind, PickerLoader> = {
  product: productLoader,
  category: listLoader(allCategories),
  collection: listLoader(allCollections),
}

export function loaderFor(kind: PickerKind): PickerLoader {
  return loaders[kind]
}

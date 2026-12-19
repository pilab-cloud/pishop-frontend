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

const productLoader: PickerLoader = {
  search: async (query) => {
    if (!query) {
      return (await client.getProducts({ limit: PRODUCT_PAGE, page: 1 })).map(productToOption)
    }
    const { products } = await client.searchProducts({ query, pagination: { limit: PRODUCT_PAGE, page: 1 } })

    return products.map(productToOption)
  },
  resolve: async (values) => {
    const products = await Promise.all(values.map((value) => client.getProduct(value)))

    return products.flatMap((product, index) =>
      product ? [{ ...productToOption(product), value: values[index] }] : [],
    )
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

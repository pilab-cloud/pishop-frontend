import type { TextField } from 'payload'

import deepMerge from '@/utilities/deepMerge'

import type { PickerKind } from './loaders'

const COMPONENTS: Record<PickerKind, string> = {
  product: '@/fields/catalog-picker/PickerField#ProductPickerField',
  category: '@/fields/catalog-picker/PickerField#CategoryPickerField',
  collection: '@/fields/catalog-picker/PickerField#CollectionPickerField',
}

const LABELS: Record<PickerKind, string> = {
  product: 'Product',
  category: 'Category',
  collection: 'Collection',
}

export type CatalogPickerFieldOptions = {
  kind: PickerKind
  name: string
  required?: boolean
  width?: string
  /** Store several values as a comma separated list (legacy "comma-separated slugs"). */
  multiple?: boolean
  maxItems?: number
  overrides?: Partial<TextField>
}

/**
 * Stored as a plain text field: the allowed values come from the storefront API
 * at runtime, so a Payload `select` would bake an empty enum into the schema and
 * reject every real value. The custom Field component renders the searchable
 * picker with thumbnails and prices.
 */
export const catalogPickerField = ({
  kind,
  name,
  required = false,
  width = '100%',
  multiple = false,
  maxItems,
  overrides = {},
}: CatalogPickerFieldOptions): TextField => {
  const field: TextField = {
    name,
    label: LABELS[kind],
    type: 'text',
    required,
    admin: {
      width,
      components: { Field: { path: COMPONENTS[kind] } },
      custom: { multiple, ...(maxItems ? { maxItems } : {}) },
    },
  }

  return deepMerge(field, overrides)
}

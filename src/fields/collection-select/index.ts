import type { TextField } from 'payload'

import { catalogPickerField } from '../catalog-picker'

type CollectionSelectFieldOptions = {
  name?: string
  required?: boolean
  overrides?: Partial<TextField>
  width?: string
}

/** Searchable collection picker. Stores the collection slug. */
export const collectionSelectField = ({
  overrides = {},
  required = false,
  name = 'collection',
  width = '100%',
}: CollectionSelectFieldOptions = {}): TextField =>
  catalogPickerField({
    kind: 'collection',
    name,
    required,
    width,
    overrides: { admin: { description: 'Select a collection from the storefront.' }, ...overrides } as Partial<TextField>,
  })

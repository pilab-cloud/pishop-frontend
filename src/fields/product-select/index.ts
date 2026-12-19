import type { TextField } from 'payload'

import { catalogPickerField } from '../catalog-picker'

type ProductSelectFieldOptions = {
  name?: string
  required?: boolean
  overrides?: Partial<TextField>
  width?: string
}

/** Searchable product picker (thumbnail, price, SKU). Stores the product id. */
export const productSelectField = ({
  overrides = {},
  required = false,
  name = 'productId',
  width = '100%',
}: ProductSelectFieldOptions = {}): TextField =>
  catalogPickerField({
    kind: 'product',
    name,
    required,
    width,
    overrides: { admin: { description: 'Select a product from the storefront.' }, ...overrides } as Partial<TextField>,
  })

import type { TextField } from 'payload'

import { catalogPickerField } from '../catalog-picker'

type CategorySelectFieldOptions = {
  name?: string
  required?: boolean
  /** Allow several categories; stored as a comma separated list of slugs. */
  multiple?: boolean
  overrides?: Partial<TextField>
  width?: string
}

/** Searchable category picker showing the category path. Stores the slug(s). */
export const categorySelectField = ({
  overrides = {},
  required = false,
  name = 'category',
  width = '100%',
  multiple = false,
}: CategorySelectFieldOptions = {}): TextField =>
  catalogPickerField({
    kind: 'category',
    name,
    required,
    width,
    multiple,
    overrides: {
      admin: { description: multiple ? 'Select one or more categories.' : 'Select a category.' },
      ...overrides,
    } as Partial<TextField>,
  })

'use client'

import type { TextFieldClientComponent } from 'payload'
import { FieldDescription, FieldError, FieldLabel, useField } from '@payloadcms/ui'
import { useCallback } from 'react'

import { CatalogPicker } from './CatalogPicker'
import { type PickerKind, loaderFor } from './loaders'
import { parseMultiValue, serializeMultiValue } from './options'

const PLACEHOLDERS: Record<PickerKind, string> = {
  product: 'Search products by name or SKU…',
  category: 'Search categories…',
  collection: 'Search collections…',
}

/**
 * Payload field component shared by all catalog pickers. The value stays a plain
 * string (product id, slug, or a comma separated list of slugs) so documents
 * written by the old dropdowns keep working.
 */
function makePickerField(kind: PickerKind): TextFieldClientComponent {
  const loader = loaderFor(kind)

  const PickerField: TextFieldClientComponent = (props) => {
    const { field, path, readOnly, validate } = props
    // `admin.custom` is the only custom bag Payload serializes to the browser.
    const options = (field.admin?.custom ?? {}) as { multiple?: boolean; maxItems?: number }
    const multiple = Boolean(options.multiple)
    const maxItems = typeof options.maxItems === 'number' ? options.maxItems : undefined

    const { value, setValue, showError, errorMessage, disabled } = useField<string>({
      potentiallyStalePath: path,
      validate: validate as never,
    })

    const values = multiple ? parseMultiValue(value) : value ? [String(value)] : []

    const onChange = useCallback(
      (next: string[]) => setValue(multiple ? serializeMultiValue(next) : (next[0] ?? '')),
      [multiple, setValue],
    )

    const resolvedPath = path ?? field.name

    return (
      <div className="field-type catalog-picker-field" style={{ marginBottom: 'var(--base)' }}>
        <FieldLabel label={field.label} required={field.required} path={resolvedPath} />
        <CatalogPicker
          mode={multiple ? 'multi' : 'single'}
          values={values}
          onChange={onChange}
          search={loader.search}
          resolve={loader.resolve}
          placeholder={PLACEHOLDERS[kind]}
          readOnly={Boolean(readOnly || disabled)}
          invalid={showError}
          maxItems={maxItems}
        />
        <FieldError path={resolvedPath} showError={showError} message={errorMessage} />
        <FieldDescription description={field.admin?.description} path={resolvedPath} />
      </div>
    )
  }

  PickerField.displayName = `${kind}PickerField`

  return PickerField
}

export const ProductPickerField = makePickerField('product')
export const CategoryPickerField = makePickerField('category')
export const CollectionPickerField = makePickerField('collection')

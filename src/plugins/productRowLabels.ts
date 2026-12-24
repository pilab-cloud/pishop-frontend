import type { Config, Field, Plugin } from 'payload'

const PRODUCT_PICKER = 'catalog-picker/PickerField#ProductPickerField'
const ROW_LABEL = '@/fields/catalog-picker/RowLabel#ProductRowLabel'

type AnyField = Field & {
  fields?: Field[]
  tabs?: { fields: Field[] }[]
  blocks?: { fields: Field[] }[]
  admin?: { initCollapsed?: boolean; components?: { Field?: unknown; RowLabel?: unknown } }
}

function isProductPicker(field: AnyField): boolean {
  const component = field.admin?.components?.Field
  const path =
    typeof component === 'string' ? component : (component as { path?: string } | undefined)?.path

  return typeof path === 'string' && path.includes(PRODUCT_PICKER)
}

/** True when a row of this array directly holds a product picker. */
function rowHoldsProduct(fields: Field[] | undefined): boolean {
  return (fields ?? []).some((field) => {
    const f = field as AnyField
    if (isProductPicker(f)) return true

    return ['row', 'collapsible'].includes(f.type) && rowHoldsProduct(f.fields)
  })
}

/**
 * Walks field trees and gives every array of products a compact, collapsed
 * layout whose row title is the product name and thumbnail, instead of
 * "Item 01". Explicit settings on a field always win.
 */
export function decorateProductArrays(fields: Field[] | undefined): void {
  for (const field of (fields ?? []) as AnyField[]) {
    if (field.type === 'array' && rowHoldsProduct(field.fields)) {
      field.admin ??= {}
      field.admin.initCollapsed ??= true
      field.admin.components ??= {}
      field.admin.components.RowLabel ??= ROW_LABEL
    }

    decorateProductArrays(field.fields)
    field.tabs?.forEach((tab) => decorateProductArrays(tab.fields))
    field.blocks?.forEach((block) => decorateProductArrays(block.fields))
  }
}

export const productRowLabels =
  (): Plugin =>
  (config: Config): Config => {
    config.collections?.forEach((collection) => decorateProductArrays(collection.fields))
    config.globals?.forEach((global) => decorateProductArrays(global.fields))
    config.blocks?.forEach((block) => decorateProductArrays(block.fields))

    return config
  }

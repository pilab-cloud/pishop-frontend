import type { Field } from 'payload'

/**
 * Splits a long flat field list into unnamed tabs. Unnamed tabs do not add a
 * path segment, so stored documents and generated types are unchanged: this is a
 * pure editor-layout change.
 *
 * `layout` maps a tab label to the field names it should contain. Fields not
 * listed (and unnamed UI fields) stay in the first tab, so nothing is lost when a
 * field is added later. Original field order is preserved inside each tab.
 */
export function withTabs(fields: Field[], layout: Record<string, string[]>): Field[] {
  const labels = Object.keys(layout)
  const tabOf = new Map<string, string>()
  for (const label of labels) {
    for (const name of layout[label]) tabOf.set(name, label)
  }

  const buckets = new Map<string, Field[]>(labels.map((label) => [label, []]))
  for (const field of fields) {
    const name = 'name' in field ? field.name : undefined
    const label = (name && tabOf.get(name)) || labels[0]
    buckets.get(label)!.push(field)
  }

  return [
    {
      type: 'tabs',
      tabs: labels
        .filter((label) => buckets.get(label)!.length > 0)
        .map((label) => ({ label, fields: buckets.get(label)! })),
    },
  ]
}

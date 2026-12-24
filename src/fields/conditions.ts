/**
 * Field visibility helpers.
 *
 * Payload calls `admin.condition(data, siblingData)` where `data` is the WHOLE
 * document. Inside a block, array row or group the controlling field lives in
 * `siblingData`, so `(data) => data.source === 'x'` silently reads the wrong
 * object and hides the field forever. Always express such conditions with these.
 */
type Condition = (data: Record<string, unknown>, siblingData: Record<string, unknown>) => boolean

/** Visible when the sibling field `name` equals one of `values`. */
export const whenSibling =
  (name: string, ...values: unknown[]): Condition =>
  (_data, siblingData) =>
    values.includes(siblingData?.[name])

/** Visible when the sibling field `name` is truthy (e.g. a checkbox). */
export const whenSiblingTruthy =
  (name: string): Condition =>
  (_data, siblingData) =>
    Boolean(siblingData?.[name])

export type CheckoutStep = 1 | 2 | 3
export type CheckoutStepSlug = 'info' | 'shipping' | 'payment'

export interface CheckoutAddress {
  address1: string
  address2?: string
  city: string
  province: string
  country: string
  zip: string
}

export interface CheckoutFormData {
  email: string
  firstName: string
  lastName: string
  phone: string
  shippingMethod: string
  shippingDestination?: string
  shippingAddress: CheckoutAddress
  billingAddress: CheckoutAddress
  invoiceSameAsShipping: boolean
  billingCompany: string
  billingTaxId: string
}

export interface PersistedFoxPostPoint {
  place_id: number
  operator_id: string
  name: string
  address: string
  zip: string
  city: string
  street: string
  geolat: number
  geolng: number
  variant: string
  depot: string
  isOutdoor: boolean
}

export interface PersistedCheckoutDraft {
  version: 1
  cartId: string | null
  step: CheckoutStep
  formData: CheckoutFormData
  foxpostPoint: PersistedFoxPostPoint | null
  updatedAt: number
}

export const CHECKOUT_DRAFT_STORAGE_KEY = 'pishop:checkout_draft:v1'

export const DEFAULT_CHECKOUT_FORM_DATA: CheckoutFormData = {
  email: '',
  firstName: '',
  lastName: '',
  phone: '',
  shippingMethod: 'foxpost',
  shippingDestination: '',
  shippingAddress: {
    address1: '',
    address2: '',
    city: '',
    province: '',
    country: 'HU',
    zip: '',
  },
  billingAddress: {
    address1: '',
    address2: '',
    city: '',
    province: '',
    country: 'HU',
    zip: '',
  },
  invoiceSameAsShipping: true,
  billingCompany: '',
  billingTaxId: '',
}

export function stepToSlug(step: CheckoutStep): CheckoutStepSlug {
  switch (step) {
    case 2:
      return 'shipping'
    case 3:
      return 'payment'
    default:
      return 'info'
  }
}

export function slugToStep(slug: string | null | undefined): CheckoutStep | null {
  switch (slug?.trim().toLowerCase()) {
    case 'info':
      return 1
    case 'shipping':
      return 2
    case 'payment':
      return 3
    default:
      return null
  }
}

export function isParcelBoxShippingMethod(method: string): boolean {
  return method === 'foxpost' || method === 'dpd-pickup'
}

export function validateInfoStep(formData: CheckoutFormData): Record<string, string> {
  const errors: Record<string, string> = {}

  if (!formData.firstName.trim()) errors.firstName = 'errors.firstName'
  if (!formData.lastName.trim()) errors.lastName = 'errors.lastName'
  if (!formData.email.trim()) errors.email = 'errors.emailRequired'
  else if (!/\S+@\S+\.\S+/.test(formData.email)) errors.email = 'errors.emailInvalid'

  return errors
}

export function validateShippingStep(formData: CheckoutFormData): Record<string, string> {
  const errors: Record<string, string> = {}
  const parcelBox = isParcelBoxShippingMethod(formData.shippingMethod)

  if (parcelBox && !formData.shippingDestination?.trim()) {
    errors.shippingDestination = 'errors.pickup'
  }

  if (formData.shippingMethod === 'dpd-pickup') {
    if (!formData.shippingAddress.city.trim()) errors.shippingCity = 'errors.city'
    if (!formData.shippingAddress.zip.trim()) errors.shippingZip = 'errors.zip'
  }

  if (formData.shippingMethod === 'dpd' || formData.shippingMethod === 'foxpost-home') {
    if (!formData.shippingAddress.address1.trim()) errors.shippingAddress1 = 'errors.address'
    if (!formData.shippingAddress.city.trim()) errors.shippingCity = 'errors.city'
    if (!formData.shippingAddress.province.trim()) errors.shippingProvince = 'errors.province'
    if (!formData.shippingAddress.zip.trim()) errors.shippingZip = 'errors.zip'
  }

  if (!formData.invoiceSameAsShipping || parcelBox) {
    if (!formData.billingAddress.address1.trim()) errors.billingAddress1 = 'errors.billingAddress'
    if (!formData.billingAddress.city.trim()) errors.billingCity = 'errors.billingCity'
    if (!formData.billingAddress.zip.trim()) errors.billingZip = 'errors.billingZip'
  }

  return errors
}

export function resolveAccessibleStep(
  requestedStep: CheckoutStep,
  formData: CheckoutFormData,
): CheckoutStep {
  if (Object.keys(validateInfoStep(formData)).length > 0) {
    return 1
  }
  if (requestedStep === 3 && Object.keys(validateShippingStep(formData)).length > 0) {
    return 2
  }
  return requestedStep
}

export function getHighestReachableStep(formData: CheckoutFormData): CheckoutStep {
  if (Object.keys(validateInfoStep(formData)).length > 0) {
    return 1
  }
  if (Object.keys(validateShippingStep(formData)).length > 0) {
    return 2
  }
  return 3
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}

function mergeAddress(
  raw: unknown,
  fallback: CheckoutAddress,
): CheckoutAddress {
  if (!raw || typeof raw !== 'object') {
    return { ...fallback }
  }
  const obj = raw as Record<string, unknown>
  return {
    address1: asString(obj.address1, fallback.address1),
    address2: asString(obj.address2, fallback.address2 ?? ''),
    city: asString(obj.city, fallback.city),
    province: asString(obj.province, fallback.province),
    country: asString(obj.country, fallback.country) || fallback.country,
    zip: asString(obj.zip, fallback.zip),
  }
}

export function mergeCheckoutFormData(raw: unknown): CheckoutFormData {
  if (!raw || typeof raw !== 'object') {
    return {
      ...DEFAULT_CHECKOUT_FORM_DATA,
      shippingAddress: { ...DEFAULT_CHECKOUT_FORM_DATA.shippingAddress },
      billingAddress: { ...DEFAULT_CHECKOUT_FORM_DATA.billingAddress },
    }
  }
  const obj = raw as Record<string, unknown>
  return {
    email: asString(obj.email, DEFAULT_CHECKOUT_FORM_DATA.email),
    firstName: asString(obj.firstName, DEFAULT_CHECKOUT_FORM_DATA.firstName),
    lastName: asString(obj.lastName, DEFAULT_CHECKOUT_FORM_DATA.lastName),
    phone: asString(obj.phone, DEFAULT_CHECKOUT_FORM_DATA.phone),
    shippingMethod:
      asString(obj.shippingMethod, DEFAULT_CHECKOUT_FORM_DATA.shippingMethod) ||
      DEFAULT_CHECKOUT_FORM_DATA.shippingMethod,
    shippingDestination: asString(
      obj.shippingDestination,
      DEFAULT_CHECKOUT_FORM_DATA.shippingDestination ?? '',
    ),
    shippingAddress: mergeAddress(obj.shippingAddress, DEFAULT_CHECKOUT_FORM_DATA.shippingAddress),
    billingAddress: mergeAddress(obj.billingAddress, DEFAULT_CHECKOUT_FORM_DATA.billingAddress),
    invoiceSameAsShipping:
      typeof obj.invoiceSameAsShipping === 'boolean'
        ? obj.invoiceSameAsShipping
        : DEFAULT_CHECKOUT_FORM_DATA.invoiceSameAsShipping,
    billingCompany: asString(obj.billingCompany, DEFAULT_CHECKOUT_FORM_DATA.billingCompany),
    billingTaxId: asString(obj.billingTaxId, DEFAULT_CHECKOUT_FORM_DATA.billingTaxId),
  }
}

function isValidFoxPostPoint(raw: unknown): raw is PersistedFoxPostPoint {
  if (!raw || typeof raw !== 'object') return false
  const obj = raw as Record<string, unknown>
  return (
    typeof obj.operator_id === 'string' &&
    typeof obj.name === 'string' &&
    typeof obj.city === 'string' &&
    typeof obj.address === 'string' &&
    typeof obj.zip === 'string'
  )
}

export function readCheckoutDraft(
  storage: Pick<Storage, 'getItem'> | null | undefined,
): PersistedCheckoutDraft | null {
  if (!storage) return null
  try {
    const raw = storage.getItem(CHECKOUT_DRAFT_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<PersistedCheckoutDraft> | null
    if (!parsed || parsed.version !== 1) return null

    const step: CheckoutStep =
      parsed.step === 1 || parsed.step === 2 || parsed.step === 3 ? parsed.step : 1
    const cartId = typeof parsed.cartId === 'string' ? parsed.cartId : null
    const formData = mergeCheckoutFormData(parsed.formData)
    const foxpostPoint = isValidFoxPostPoint(parsed.foxpostPoint) ? parsed.foxpostPoint : null
    const updatedAt = typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now()

    return {
      version: 1,
      cartId,
      step,
      formData,
      foxpostPoint,
      updatedAt,
    }
  } catch {
    return null
  }
}

export function writeCheckoutDraft(
  storage: Pick<Storage, 'setItem'> | null | undefined,
  draft: PersistedCheckoutDraft,
): void {
  if (!storage) return
  try {
    storage.setItem(CHECKOUT_DRAFT_STORAGE_KEY, JSON.stringify(draft))
  } catch {
    // Ignore storage quota or privacy-mode errors.
  }
}

export function clearCheckoutDraft(
  storage: Pick<Storage, 'removeItem'> | null | undefined,
): void {
  if (!storage) return
  try {
    storage.removeItem(CHECKOUT_DRAFT_STORAGE_KEY)
  } catch {
    // Ignore storage access errors.
  }
}

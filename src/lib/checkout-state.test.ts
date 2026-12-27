import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import {
  CHECKOUT_DRAFT_STORAGE_KEY,
  DEFAULT_CHECKOUT_FORM_DATA,
  clearCheckoutDraft,
  getHighestReachableStep,
  readCheckoutDraft,
  resolveAccessibleStep,
  slugToStep,
  stepToSlug,
  validateInfoStep,
  validateShippingStep,
  writeCheckoutDraft,
  type CheckoutFormData,
} from './checkout-state.ts'

function createMemoryStorage() {
  const data = new Map<string, string>()
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value)
    },
    removeItem: (key: string) => {
      data.delete(key)
    },
  }
}

function validInfoForm(overrides?: Partial<CheckoutFormData>): CheckoutFormData {
  return {
    ...DEFAULT_CHECKOUT_FORM_DATA,
    firstName: 'Anna',
    lastName: 'Kovács',
    email: 'anna@example.com',
    shippingAddress: { ...DEFAULT_CHECKOUT_FORM_DATA.shippingAddress },
    billingAddress: { ...DEFAULT_CHECKOUT_FORM_DATA.billingAddress },
    ...overrides,
  }
}

describe('stepToSlug / slugToStep', () => {
  it('roundtrips all valid checkout steps', () => {
    assert.equal(stepToSlug(1), 'info')
    assert.equal(stepToSlug(2), 'shipping')
    assert.equal(stepToSlug(3), 'payment')
    assert.equal(slugToStep('info'), 1)
    assert.equal(slugToStep('SHIPPING'), 2)
    assert.equal(slugToStep(' payment '), 3)
  })

  it('returns null for unknown slugs', () => {
    assert.equal(slugToStep('review'), null)
    assert.equal(slugToStep(''), null)
    assert.equal(slugToStep(null), null)
    assert.equal(slugToStep(undefined), null)
  })
})

describe('checkout step validation', () => {
  it('validates contact info fields', () => {
    assert.deepEqual(validateInfoStep(DEFAULT_CHECKOUT_FORM_DATA), {
      firstName: 'errors.firstName',
      lastName: 'errors.lastName',
      email: 'errors.emailRequired',
    })
    assert.deepEqual(validateInfoStep(validInfoForm({ email: 'not-an-email' })), {
      email: 'errors.emailInvalid',
    })
    assert.deepEqual(validateInfoStep(validInfoForm()), {})
  })

  it('requires pickup point and billing address for FoxPost even when invoiceSameAsShipping is true', () => {
    const errors = validateShippingStep(validInfoForm({ shippingMethod: 'foxpost' }))
    assert.deepEqual(errors, {
      shippingDestination: 'errors.pickup',
      billingAddress1: 'errors.billingAddress',
      billingCity: 'errors.billingCity',
      billingZip: 'errors.billingZip',
    })

    const validFoxpost = validInfoForm({
      shippingMethod: 'foxpost',
      shippingDestination: 'hu-bp-01',
      billingAddress: {
        address1: 'Andrássy út 1.',
        city: 'Budapest',
        province: 'Pest',
        country: 'HU',
        zip: '1061',
      },
    })
    assert.deepEqual(validateShippingStep(validFoxpost), {})
  })

  it('requires pickup id, city, zip, and billing address for DPD Pickup', () => {
    const errors = validateShippingStep(validInfoForm({ shippingMethod: 'dpd-pickup' }))
    assert.deepEqual(errors, {
      shippingDestination: 'errors.pickup',
      shippingCity: 'errors.city',
      shippingZip: 'errors.zip',
      billingAddress1: 'errors.billingAddress',
      billingCity: 'errors.billingCity',
      billingZip: 'errors.billingZip',
    })
  })

  it('validates home delivery addresses and separate billing address when unchecked', () => {
    const missingShipping = validateShippingStep(
      validInfoForm({ shippingMethod: 'dpd', invoiceSameAsShipping: true }),
    )
    assert.deepEqual(missingShipping, {
      shippingAddress1: 'errors.address',
      shippingCity: 'errors.city',
      shippingProvince: 'errors.province',
      shippingZip: 'errors.zip',
    })

    const validHomeSameBilling = validInfoForm({
      shippingMethod: 'foxpost-home',
      invoiceSameAsShipping: true,
      shippingAddress: {
        address1: 'Fő utca 10.',
        city: 'Szeged',
        province: 'Csongrád',
        country: 'HU',
        zip: '6720',
      },
    })
    assert.deepEqual(validateShippingStep(validHomeSameBilling), {})

    const missingSeparateBilling = validateShippingStep({
      ...validHomeSameBilling,
      invoiceSameAsShipping: false,
    })
    assert.deepEqual(missingSeparateBilling, {
      billingAddress1: 'errors.billingAddress',
      billingCity: 'errors.billingCity',
      billingZip: 'errors.billingZip',
    })
  })
})

describe('resolveAccessibleStep / getHighestReachableStep', () => {
  it('clamps step 3 to 1 when info is missing', () => {
    assert.equal(resolveAccessibleStep(3, DEFAULT_CHECKOUT_FORM_DATA), 1)
    assert.equal(getHighestReachableStep(DEFAULT_CHECKOUT_FORM_DATA), 1)
  })

  it('clamps step 3 to 2 when shipping or billing is incomplete', () => {
    const infoOnly = validInfoForm()
    assert.equal(resolveAccessibleStep(3, infoOnly), 2)
    assert.equal(resolveAccessibleStep(2, infoOnly), 2)
    assert.equal(getHighestReachableStep(infoOnly), 2)
  })

  it('allows step 3 when both info and shipping are complete', () => {
    const complete = validInfoForm({
      shippingMethod: 'dpd',
      invoiceSameAsShipping: true,
      shippingAddress: {
        address1: 'Váci út 5.',
        city: 'Budapest',
        province: 'Pest',
        country: 'HU',
        zip: '1134',
      },
    })
    assert.equal(resolveAccessibleStep(3, complete), 3)
    assert.equal(getHighestReachableStep(complete), 3)
  })
})

describe('checkout draft storage helpers', () => {
  it('roundtrips a valid draft and merges missing nested fields safely', () => {
    const storage = createMemoryStorage()
    const draft = {
      version: 1 as const,
      cartId: 'cart-123',
      step: 2 as const,
      formData: validInfoForm({ phone: '+36301234567' }),
      foxpostPoint: {
        place_id: 101,
        operator_id: 'hu-bp-01',
        name: 'FoxPost Westend',
        address: 'Váci út 1-3.',
        zip: '1062',
        city: 'Budapest',
        street: 'Váci út 1-3.',
        geolat: 47.513,
        geolng: 19.059,
        variant: 'A',
        depot: 'BP1',
        isOutdoor: false,
      },
      updatedAt: 123456,
    }
    writeCheckoutDraft(storage, draft)
    assert.deepEqual(readCheckoutDraft(storage), draft)

    // Partial nested address merges cleanly with defaults
    storage.setItem(
      CHECKOUT_DRAFT_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        step: 2,
        formData: { email: 'partial@example.com', shippingAddress: { city: 'Győr' } },
      }),
    )
    const merged = readCheckoutDraft(storage)
    assert.ok(merged)
    assert.equal(merged.formData.email, 'partial@example.com')
    assert.equal(merged.formData.shippingAddress.city, 'Győr')
    assert.equal(merged.formData.shippingAddress.country, 'HU')
    assert.equal(merged.formData.invoiceSameAsShipping, true)
    assert.equal(merged.foxpostPoint, null)
  })

  it('clears draft and ignores corrupt JSON, wrong versions, or throwing storage', () => {
    const storage = createMemoryStorage()
    storage.setItem(CHECKOUT_DRAFT_STORAGE_KEY, '{bad-json')
    assert.equal(readCheckoutDraft(storage), null)

    storage.setItem(CHECKOUT_DRAFT_STORAGE_KEY, JSON.stringify({ version: 2, step: 3 }))
    assert.equal(readCheckoutDraft(storage), null)

    clearCheckoutDraft(storage)
    assert.equal(storage.getItem(CHECKOUT_DRAFT_STORAGE_KEY), null)

    const throwingStorage = {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('blocked')
      },
      removeItem: () => {
        throw new Error('blocked')
      },
    }
    assert.equal(readCheckoutDraft(throwingStorage), null)
    assert.doesNotThrow(() =>
      writeCheckoutDraft(throwingStorage, {
        version: 1,
        cartId: null,
        step: 1,
        formData: DEFAULT_CHECKOUT_FORM_DATA,
        foxpostPoint: null,
        updatedAt: 0,
      }),
    )
    assert.doesNotThrow(() => clearCheckoutDraft(throwingStorage))
  })
})

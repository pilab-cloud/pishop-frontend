import { create } from 'zustand'
import type { FoxPostPoint } from '@/components/ui/foxpost-select-combobox'
import {
  DEFAULT_CHECKOUT_FORM_DATA,
  clearCheckoutDraft,
  readCheckoutDraft,
  resolveAccessibleStep,
  slugToStep,
  writeCheckoutDraft,
  type CheckoutFormData,
  type CheckoutStep,
} from '@/lib/checkout-state'

function getLocalStorage(): Storage | null {
  if (typeof window === 'undefined') return null
  try {
    return window.localStorage
  } catch {
    return null
  }
}

function persistState(
  cartId: string | null,
  step: CheckoutStep,
  formData: CheckoutFormData,
  foxpostPoint: FoxPostPoint | null,
): void {
  writeCheckoutDraft(getLocalStorage(), {
    version: 1,
    cartId,
    step,
    formData,
    foxpostPoint,
    updatedAt: Date.now(),
  })
}

function freshDefaultFormData(): CheckoutFormData {
  return {
    ...DEFAULT_CHECKOUT_FORM_DATA,
    shippingAddress: { ...DEFAULT_CHECKOUT_FORM_DATA.shippingAddress },
    billingAddress: { ...DEFAULT_CHECKOUT_FORM_DATA.billingAddress },
  }
}

interface CheckoutStoreState {
  hydrated: boolean
  cartId: string | null
  step: CheckoutStep
  formData: CheckoutFormData
  foxpostPoint: FoxPostPoint | null
  hydrate: (cartId: string | null, urlStepSlug?: string | null) => void
  setStep: (step: CheckoutStep) => void
  setField: (field: keyof CheckoutFormData, value: string) => void
  setAddressField: (
    addressType: 'shippingAddress' | 'billingAddress',
    field: string,
    value: string,
  ) => void
  setInvoiceSameAsShipping: (same: boolean) => void
  setFoxpostPoint: (point: FoxPostPoint | undefined) => void
  reset: () => void
}

export const useCheckoutStore = create<CheckoutStoreState>((set, get) => ({
  hydrated: false,
  cartId: null,
  step: 1,
  formData: freshDefaultFormData(),
  foxpostPoint: null,

  hydrate: (cartId, urlStepSlug) => {
    const draft = readCheckoutDraft(getLocalStorage())
    const formData = draft ? draft.formData : freshDefaultFormData()
    const foxpostPoint = draft?.foxpostPoint ?? null
    const cartChanged = Boolean(draft?.cartId && cartId && draft.cartId !== cartId)
    const urlStep = slugToStep(urlStepSlug)
    const candidateStep: CheckoutStep = cartChanged ? 1 : (urlStep ?? draft?.step ?? 1)
    const nextStep = resolveAccessibleStep(candidateStep, formData)
    const nextCartId = cartId ?? draft?.cartId ?? null

    persistState(nextCartId, nextStep, formData, foxpostPoint)
    set({
      hydrated: true,
      cartId: nextCartId,
      step: nextStep,
      formData,
      foxpostPoint,
    })
  },

  setStep: (requestedStep) => {
    const { cartId, formData, foxpostPoint } = get()
    const nextStep = resolveAccessibleStep(requestedStep, formData)
    persistState(cartId, nextStep, formData, foxpostPoint)
    set({ step: nextStep })
  },

  setField: (field, value) => {
    const { cartId, step, formData, foxpostPoint } = get()
    const switchingShippingMethod =
      field === 'shippingMethod' && value !== formData.shippingMethod
    const nextFormData: CheckoutFormData = {
      ...formData,
      [field]: value,
      ...(switchingShippingMethod ? { shippingDestination: '' } : {}),
    }
    const nextFoxpostPoint = switchingShippingMethod ? null : foxpostPoint
    persistState(cartId, step, nextFormData, nextFoxpostPoint)
    set({ formData: nextFormData, foxpostPoint: nextFoxpostPoint })
  },

  setAddressField: (addressType, field, value) => {
    const { cartId, step, formData, foxpostPoint } = get()
    const nextFormData: CheckoutFormData = {
      ...formData,
      [addressType]: {
        ...formData[addressType],
        [field]: value,
      },
    }
    persistState(cartId, step, nextFormData, foxpostPoint)
    set({ formData: nextFormData })
  },

  setInvoiceSameAsShipping: (same) => {
    const { cartId, step, formData, foxpostPoint } = get()
    const nextFormData: CheckoutFormData = {
      ...formData,
      invoiceSameAsShipping: same,
    }
    persistState(cartId, step, nextFormData, foxpostPoint)
    set({ formData: nextFormData })
  },

  setFoxpostPoint: (point) => {
    const { cartId, step, formData } = get()
    const nextPoint = point ?? null
    persistState(cartId, step, formData, nextPoint)
    set({ foxpostPoint: nextPoint })
  },

  reset: () => {
    clearCheckoutDraft(getLocalStorage())
    set({
      cartId: null,
      step: 1,
      formData: freshDefaultFormData(),
      foxpostPoint: null,
    })
  },
}))

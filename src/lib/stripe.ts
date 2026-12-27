import { loadStripe, type Appearance, type Stripe } from '@stripe/stripe-js'

export const STRIPE_CHECKOUT_APPEARANCE: Appearance = {
  theme: 'flat',
  variables: {
    colorPrimary: '#212121',
    colorBackground: '#ffffff',
    colorText: '#212121',
    colorTextSecondary: '#6b6b6b',
    colorDanger: '#d9232d',
    borderRadius: '0px',
    spacingUnit: '4px',
    fontSizeBase: '15px',
  },
  rules: {
    '.Input': {
      border: '1px solid #9a9a9a',
      borderRadius: '0px',
      boxShadow: 'none',
      padding: '10px 12px',
    },
    '.Input:focus': {
      border: '1px solid #f5c615',
      boxShadow: '0 0 0 2px rgba(245, 198, 21, 0.3)',
    },
    '.Tab': {
      border: '1px solid #e5e5e5',
      borderRadius: '0px',
      boxShadow: 'none',
    },
    '.Tab--selected': {
      border: '1px solid #212121',
      boxShadow: 'none',
    },
    '.AccordionItem': {
      border: '1px solid #e5e5e5',
      borderRadius: '0px',
      boxShadow: 'none',
    },
    '.CheckboxInput': {
      width: '18px',
      height: '18px',
      border: '1px solid #9a9a9a',
      borderRadius: '2px',
      backgroundColor: '#ffffff',
    },
    '.CheckboxInput--checked': {
      borderColor: '#212121',
      backgroundColor: '#212121',
    },
    '.CheckboxLabel': {
      fontSize: '13px',
      color: '#212121',
      lineHeight: '1.35',
    },
  },
}

const stripePromises = new Map<string, Promise<Stripe | null>>()

function normalizePublishableKey(key?: string): string {
  const trimmed = (key ?? '').trim()
  if (!trimmed || trimmed.includes('replace_me')) return ''
  return trimmed
}

export function getStripe(publishableKey?: string): Promise<Stripe | null> {
  const effectiveKey =
    normalizePublishableKey(publishableKey) ||
    normalizePublishableKey(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY)
  if (!effectiveKey) return Promise.resolve(null)

  const cached = stripePromises.get(effectiveKey)
  if (cached) return cached

  const promise = loadStripe(effectiveKey)
  stripePromises.set(effectiveKey, promise)
  return promise
}

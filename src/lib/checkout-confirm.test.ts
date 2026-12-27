import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import {
  PENDING_CHECKOUT_REDIRECT_KEY,
  buildCheckoutReturnBaseUrl,
  buildStripeConfirmOptions,
  clearPendingCheckoutRedirect,
  resolveRedirectCheckoutId,
  savePendingCheckoutRedirect,
} from './checkout-confirm.ts'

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

describe('buildStripeConfirmOptions', () => {
  it('always sets redirect: if_required and never includes returnUrl', () => {
    const opts = buildStripeConfirmOptions({
      sessionEmail: null,
      customerEmail: '  buyer@example.com  ',
    })
    assert.deepEqual(opts, {
      redirect: 'if_required',
      email: 'buyer@example.com',
    })
    assert.equal('returnUrl' in opts, false)
  })

  it('omits email when the Stripe session already has one', () => {
    const opts = buildStripeConfirmOptions({
      sessionEmail: 'server@example.com',
      customerEmail: 'client@example.com',
    })
    assert.deepEqual(opts, { redirect: 'if_required' })
    assert.equal('email' in opts, false)
    assert.equal('returnUrl' in opts, false)
  })

  it('includes trimmed customerEmail when sessionEmail is blank', () => {
    assert.deepEqual(
      buildStripeConfirmOptions({
        sessionEmail: '   ',
        customerEmail: ' guest@example.com ',
      }),
      {
        redirect: 'if_required',
        email: 'guest@example.com',
      },
    )
  })

  it('omits email when both emails are empty or missing', () => {
    assert.deepEqual(buildStripeConfirmOptions({}), { redirect: 'if_required' })
    assert.deepEqual(
      buildStripeConfirmOptions({ sessionEmail: '', customerEmail: '   ' }),
      { redirect: 'if_required' },
    )
  })
})

describe('buildCheckoutReturnBaseUrl', () => {
  it('accepts http and https origins with a pathname', () => {
    assert.equal(
      buildCheckoutReturnBaseUrl({ origin: 'http://localhost:3001', pathname: '/checkout' }),
      'http://localhost:3001/checkout',
    )
    assert.equal(
      buildCheckoutReturnBaseUrl({ origin: 'https://shop.pilab.hu', pathname: '/checkout' }),
      'https://shop.pilab.hu/checkout',
    )
  })

  it('rejects non-http(s) origins or empty values', () => {
    assert.equal(buildCheckoutReturnBaseUrl(null), undefined)
    assert.equal(buildCheckoutReturnBaseUrl({}), undefined)
    assert.equal(
      buildCheckoutReturnBaseUrl({ origin: 'javascript:alert(1)', pathname: '/checkout' }),
      undefined,
    )
    assert.equal(
      buildCheckoutReturnBaseUrl({ origin: 'https://shop.pilab.hu', pathname: '  ' }),
      undefined,
    )
    assert.equal(buildCheckoutReturnBaseUrl({ origin: '', pathname: '/checkout' }), undefined)
  })
})

describe('pending checkout redirect storage helpers', () => {
  it('prioritizes complete_checkout over stripe_session_id', () => {
    const storage = createMemoryStorage()
    savePendingCheckoutRedirect(storage, {
      checkoutSessionId: 'chk_stored',
      stripeSessionId: 'cs_123',
    })
    const params = new URLSearchParams('complete_checkout=chk_query&stripe_session_id=cs_123')
    assert.equal(resolveRedirectCheckoutId(params, storage), 'chk_query')
  })

  it('resolves checkoutSessionId for a matching stripe_session_id', () => {
    const storage = createMemoryStorage()
    savePendingCheckoutRedirect(storage, {
      checkoutSessionId: 'chk_1',
      stripeSessionId: 'cs_match',
    })
    assert.equal(
      resolveRedirectCheckoutId(new URLSearchParams('stripe_session_id=cs_match'), storage),
      'chk_1',
    )
  })

  it('rejects mismatched stripe_session_id', () => {
    const storage = createMemoryStorage()
    savePendingCheckoutRedirect(storage, {
      checkoutSessionId: 'chk_1',
      stripeSessionId: 'cs_expected',
    })
    assert.equal(
      resolveRedirectCheckoutId(new URLSearchParams('stripe_session_id=cs_other'), storage),
      null,
    )
  })

  it('resolves checkoutSessionId when stored record omitted stripeSessionId', () => {
    const storage = createMemoryStorage()
    savePendingCheckoutRedirect(storage, {
      checkoutSessionId: 'chk_no_cs',
    })
    assert.equal(
      resolveRedirectCheckoutId(new URLSearchParams('stripe_session_id=cs_any'), storage),
      'chk_no_cs',
    )
  })

  it('clears the pending checkout redirect record', () => {
    const storage = createMemoryStorage()
    savePendingCheckoutRedirect(storage, { checkoutSessionId: 'chk_1', stripeSessionId: 'cs_1' })
    assert.ok(storage.getItem(PENDING_CHECKOUT_REDIRECT_KEY))
    clearPendingCheckoutRedirect(storage)
    assert.equal(storage.getItem(PENDING_CHECKOUT_REDIRECT_KEY), null)
  })

  it('handles corrupt JSON and throwing storage gracefully', () => {
    const corrupt = createMemoryStorage()
    corrupt.setItem(PENDING_CHECKOUT_REDIRECT_KEY, '{not-json')
    assert.equal(
      resolveRedirectCheckoutId(new URLSearchParams('stripe_session_id=cs_1'), corrupt),
      null,
    )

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
    assert.doesNotThrow(() =>
      savePendingCheckoutRedirect(throwingStorage, { checkoutSessionId: 'chk_1' }),
    )
    assert.doesNotThrow(() => clearPendingCheckoutRedirect(throwingStorage))
    assert.equal(
      resolveRedirectCheckoutId(new URLSearchParams('stripe_session_id=cs_1'), throwingStorage),
      null,
    )
  })
})

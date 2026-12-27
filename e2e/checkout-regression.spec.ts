import { expect, test, type Page } from '@playwright/test'

const CART_ID = 'cart-e2e-1'
const CHECKOUT_SESSION_ID = 'chk-e2e-1'
const ORDER_ID = 'ORD-E2E-REGRESSION-1'
const STRIPE_SESSION_ID = 'cs_test_e2e_1'

const FOXPOST_FIXTURE = [
  {
    place_id: 900001,
    operator_id: 'FOX-E2E-01',
    name: 'E2E Test Pickup Point',
    address: 'Fő utca 1.',
    zip: '1067',
    city: 'Budapest',
    street: 'Fő utca',
    geolat: 47.5,
    geolng: 19.05,
    variant: 'zbox',
    depot: 'BUD',
    isOutdoor: false,
  },
]

const MONEY = (amount: number, currencyCode = 'HUF') => ({
  __typename: 'Money',
  amount,
  currencyCode,
})

const ADDRESS = (overrides?: Record<string, unknown>) => ({
  __typename: 'Address',
  id: 'addr-e2e-1',
  firstName: 'Anna',
  lastName: 'Kovács',
  company: null,
  address1: 'Váci utca 10.',
  address2: '',
  city: 'Budapest',
  province: 'Pest',
  country: 'HU',
  zip: '1052',
  phone: '+36301234567',
  ...overrides,
})

const PRODUCT = {
  __typename: 'Product',
  id: 'prod-e2e-1',
  sku: 'E2E-001',
  name: 'E2E ThinkPad Laptop',
  slug: 'e2e-thinkpad-laptop',
  description: 'Regression test product',
  shortDescription: 'Regression test product',
  basePrice: MONEY(10000),
  compareAtPrice: null,
  images: [],
  createdAt: '2026-12-26T00:00:00Z',
  updatedAt: '2026-12-26T00:00:00Z',
}

const SHIPPING_COST_BY_METHOD: Record<string, number> = {
  foxpost: 0,
  'dpd-pickup': 1290,
  dpd: 1990,
  'foxpost-home': 1990,
}

function buildMockCart(shippingMethodId = 'foxpost', discountAmount = 10000) {
  const shippingCost = SHIPPING_COST_BY_METHOD[shippingMethodId] ?? 0
  const totalAmount = Math.max(10000 - discountAmount + shippingCost, 0)
  return {
    __typename: 'Cart',
    id: CART_ID,
    userId: null,
    sessionId: 'sess-e2e-1',
    items: [
      {
        __typename: 'CartItem',
        id: 'item-e2e-1',
        productId: PRODUCT.id,
        variantId: null,
        product: {
          __typename: 'Product',
          id: PRODUCT.id,
          name: PRODUCT.name,
          slug: PRODUCT.slug,
          basePrice: PRODUCT.basePrice,
          images: [],
        },
        variant: null,
        quantity: 1,
        unitPrice: MONEY(10000),
        totalPrice: MONEY(10000),
        appliedDiscounts: [],
        addedAt: '2026-12-26T00:00:00Z',
        updatedAt: '2026-12-26T00:00:00Z',
      },
    ],
    totals: {
      __typename: 'CartTotals',
      subtotal: MONEY(10000),
      tax: MONEY(2126),
      shipping: MONEY(shippingCost),
      discount: MONEY(discountAmount),
      total: MONEY(totalAmount),
      itemCount: 1,
      weight: 1.2,
    },
    appliedCoupons: [],
    bookedGiftCards: [],
    shipping: {
      __typename: 'CartShipping',
      method: {
        __typename: 'ShippingMethod',
        id: shippingMethodId,
        name: shippingMethodId,
        description: shippingMethodId,
        cost: MONEY(shippingCost),
        estimatedDays: 2,
        isActive: true,
      },
      destination: null,
      cost: MONEY(shippingCost),
      estimatedDays: 2,
      trackingNumber: null,
    },
    expiresAt: '2026-12-27T00:00:00Z',
    createdAt: '2026-12-26T00:00:00Z',
    updatedAt: '2026-12-26T00:00:00Z',
  }
}

function buildMockCheckoutSession(status = 'PENDING_PAYMENT') {
  return {
    __typename: 'CheckoutSession',
    id: CHECKOUT_SESSION_ID,
    cartId: CART_ID,
    cart: {
      __typename: 'Cart',
      id: CART_ID,
      items: [
        {
          __typename: 'CartItem',
          id: 'item-e2e-1',
          productId: PRODUCT.id,
          variantId: null,
          product: {
            __typename: 'Product',
            id: PRODUCT.id,
            name: PRODUCT.name,
            slug: PRODUCT.slug,
            basePrice: PRODUCT.basePrice,
            images: [],
          },
          variant: null,
          quantity: 1,
          unitPrice: MONEY(10000),
          totalPrice: MONEY(10000),
          appliedDiscounts: [],
        },
      ],
      totals: {
        __typename: 'CartTotals',
        subtotal: MONEY(10000),
        tax: MONEY(2126),
        shipping: MONEY(0),
        discount: MONEY(10000),
        total: MONEY(0),
        itemCount: 1,
      },
    },
    customer: {
      __typename: 'CheckoutCustomer',
      email: 'anna@example.com',
      firstName: 'Anna',
      lastName: 'Kovács',
      phone: '+36301234567',
      isGuest: true,
      billingAddress: ADDRESS(),
      shippingAddress: ADDRESS(),
    },
    shipping: {
      __typename: 'CheckoutShipping',
      method: {
        __typename: 'ShippingMethod',
        id: 'foxpost',
        name: 'FoxPost',
        description: 'FoxPost parcel box',
        cost: MONEY(0),
        estimatedDays: 2,
      },
      address: ADDRESS(),
      cost: MONEY(0),
    },
    payment: {
      __typename: 'CheckoutPayment',
      intentId: 'pi-e2e-1',
      clientSecret: 'cs_test_secret_e2e',
      methods: [],
      selectedMethod: {
        __typename: 'PaymentMethod',
        id: 'stripe',
        type: 'CREDIT_CARD',
        name: 'Card',
      },
      status: status === 'PAYMENT_SUCCEEDED' ? 'SUCCEEDED' : 'PENDING',
    },
    totals: {
      __typename: 'CheckoutTotals',
      subtotal: MONEY(10000),
      tax: MONEY(2126),
      shipping: MONEY(0),
      discount: MONEY(10000),
      total: MONEY(0),
      currency: 'HUF',
    },
    status,
    expiresAt: '2026-12-27T00:00:00Z',
    createdAt: '2026-12-26T00:00:00Z',
    updatedAt: '2026-12-26T00:00:00Z',
  }
}

function buildMockOrder(orderId = ORDER_ID) {
  return {
    __typename: 'Order',
    id: orderId,
    orderNumber: orderId,
    customerId: null,
    customerEmail: 'anna@example.com',
    status: 'CONFIRMED',
    items: [
      {
        __typename: 'OrderItem',
        id: 'order-item-e2e-1',
        productId: PRODUCT.id,
        variantId: null,
        product: PRODUCT,
        variant: null,
        quantity: 1,
        unitPrice: MONEY(10000),
        totalPrice: MONEY(10000),
        discounts: [],
        appliedDiscounts: [],
      },
    ],
    totals: {
      __typename: 'OrderTotals',
      subtotal: MONEY(10000),
      tax: MONEY(2126),
      shipping: MONEY(0),
      discount: MONEY(10000),
      total: MONEY(0),
      currency: 'HUF',
    },
    appliedCoupons: [],
    shipping: {
      __typename: 'OrderShipping',
      method: {
        __typename: 'ShippingMethod',
        id: 'foxpost',
        name: 'FoxPost',
        description: 'FoxPost parcel box',
        cost: MONEY(0),
        estimatedDays: 2,
      },
      address: ADDRESS({ address1: 'FoxPost: E2E Test Pickup Point (FOX-E2E-01) - Fő utca 1.' }),
      cost: MONEY(0),
      trackingNumber: null,
      status: 'PENDING',
      estimatedDelivery: null,
    },
    payment: {
      __typename: 'OrderPayment',
      id: 'pay-e2e-1',
      method: {
        __typename: 'PaymentMethod',
        id: 'stripe',
        type: 'CREDIT_CARD',
        name: 'Card',
        description: 'Stripe card payment',
        isActive: true,
        metadata: null,
      },
      status: 'SUCCEEDED',
      amount: MONEY(0),
      currency: 'HUF',
      transactionId: 'tx-e2e-1',
      processedAt: '2026-12-26T00:00:00Z',
    },
    billing: {
      __typename: 'OrderBilling',
      address: ADDRESS(),
      taxId: '12345678-1-42',
      company: 'E2E Test Kft.',
    },
    tracking: {
      __typename: 'OrderTracking',
      status: 'CONFIRMED',
      history: [
        {
          __typename: 'OrderStatusHistory',
          status: 'CONFIRMED',
          timestamp: '2026-12-26T00:00:00Z',
          note: 'Order confirmed',
          updatedBy: 'system',
        },
      ],
      estimatedDelivery: null,
      trackingNumber: null,
      trackingUrl: null,
    },
    metadata: null,
    createdAt: '2026-12-26T00:00:00Z',
    updatedAt: '2026-12-26T00:00:00Z',
  }
}

interface MockStats {
  createCheckoutCalls: number
  processPaymentCalls: number
  createOrderCalls: number
  getOrderCalls: number
  setShippingInputs: Array<{ methodId?: string; destination?: Record<string, unknown> }>
}

async function setupCheckoutMocks(
  page: Page,
  options?: { seedCart?: boolean; orderId?: string; discountAmount?: number },
): Promise<MockStats> {
  const seedCart = options?.seedCart ?? true
  const orderId = options?.orderId ?? ORDER_ID
  const discountAmount = options?.discountAmount ?? 10000
  let orderCreated = false
  const stats: MockStats = {
    createCheckoutCalls: 0,
    processPaymentCalls: 0,
    createOrderCalls: 0,
    getOrderCalls: 0,
    setShippingInputs: [],
  }

  await page.addInitScript((cartId) => {
    if (cartId) {
      window.localStorage.setItem('pishop_cart_id', cartId)
    }
  }, seedCart ? CART_ID : '')

  await page.route('https://cdn.foxpost.hu/foxplus.json', (route) =>
    route.fulfill({ json: FOXPOST_FIXTURE }),
  )

  await page.route('**/api/storefront/graphql', async (route) => {
    const req = route.request()
    let body: {
      operationName?: string
      query?: string
      variables?: {
        providerId?: string
        input?: { methodId?: string; destination?: Record<string, unknown> }
      }
    } = {}
    try {
      body = req.postDataJSON() as typeof body
    } catch {
      body = {}
    }

    const op = body.operationName || ''
    const query = body.query || ''

    if (op === 'GetShippingProviders' || query.includes('shippingProviders')) {
      return route.fulfill({
        json: {
          data: {
            shippingProviders: [
              {
                __typename: 'ShippingProvider',
                id: 'foxpost',
                name: 'FoxPost',
                description: 'FoxPost',
                supportedDeliveryTypes: ['PARCEL_BOX', 'HOME_DELIVERY'],
                isActive: true,
                logoUrl: null,
                contactInfo: null,
              },
              {
                __typename: 'ShippingProvider',
                id: 'dpd',
                name: 'DPD Hungary',
                description: 'DPD',
                supportedDeliveryTypes: ['HOME_DELIVERY', 'PICKUP_POINT'],
                isActive: true,
                logoUrl: null,
                contactInfo: null,
              },
            ],
          },
        },
      })
    }

    if (op === 'GetShippingMethods' || query.includes('shippingMethods(')) {
      const providerId = body.variables?.providerId
      const methods =
        providerId === 'foxpost'
          ? [
              { __typename: 'ShippingMethod', id: 'foxpost', name: 'FoxPost Box', description: '', cost: MONEY(0), estimatedDays: 2, isActive: true, deliveryType: 'PARCEL_BOX', provider: { id: 'foxpost', name: 'FoxPost' }, zones: [] },
              { __typename: 'ShippingMethod', id: 'foxpost-home', name: 'FoxPost Home', description: '', cost: MONEY(1990), estimatedDays: 3, isActive: true, deliveryType: 'HOME_DELIVERY', provider: { id: 'foxpost', name: 'FoxPost' }, zones: [] },
            ]
          : [
              { __typename: 'ShippingMethod', id: 'dpd', name: 'DPD Home', description: '', cost: MONEY(1990), estimatedDays: 2, isActive: true, deliveryType: 'HOME_DELIVERY', provider: { id: 'dpd', name: 'DPD Hungary' }, zones: [] },
              { __typename: 'ShippingMethod', id: 'dpd-pickup', name: 'DPD Pickup', description: '', cost: MONEY(1290), estimatedDays: 2, isActive: true, deliveryType: 'PICKUP_POINT', provider: { id: 'dpd', name: 'DPD Hungary' }, zones: [] },
            ]
      return route.fulfill({ json: { data: { shippingMethods: methods } } })
    }

    if (op === 'GetCart' || query.includes('query GetCart')) {
      return route.fulfill({
        json: { data: { cart: orderCreated ? null : buildMockCart('foxpost', discountAmount) } },
      })
    }

    if (op === 'CreateCart' || query.includes('mutation CreateCart')) {
      return route.fulfill({
        json: {
          data: {
            createCart: {
              __typename: 'CartResponse',
              success: true,
              cart: buildMockCart('foxpost', discountAmount),
              errors: [],
            },
          },
        },
      })
    }

    if (op === 'SetShippingMethod' || query.includes('mutation SetShippingMethod')) {
      const methodId = body.variables?.input?.methodId || 'foxpost'
      stats.setShippingInputs.push({
        methodId,
        destination: body.variables?.input?.destination,
      })
      return route.fulfill({
        json: {
          data: {
            setShippingMethod: {
              __typename: 'ShippingMethodResponse',
              success: true,
              cart: buildMockCart(methodId, discountAmount),
              errors: [],
            },
          },
        },
      })
    }

    if (op === 'CreateCheckout' || query.includes('mutation CreateCheckout')) {
      stats.createCheckoutCalls += 1
      return route.fulfill({
        json: {
          data: {
            createCheckout: {
              __typename: 'CreateCheckoutResponse',
              success: true,
              session: buildMockCheckoutSession('PENDING_PAYMENT'),
              errors: [],
            },
          },
        },
      })
    }

    if (op === 'ProcessPayment' || query.includes('mutation ProcessPayment')) {
      stats.processPaymentCalls += 1
      return route.fulfill({
        json: {
          data: {
            processPayment: {
              __typename: 'ProcessPaymentResponse',
              success: true,
              session: {
                __typename: 'CheckoutSession',
                id: CHECKOUT_SESSION_ID,
                status: 'PAYMENT_SUCCEEDED',
                payment: {
                  __typename: 'CheckoutPayment',
                  status: 'SUCCEEDED',
                  intentId: 'pi-e2e-1',
                  selectedMethod: {
                    __typename: 'PaymentMethod',
                    id: 'stripe',
                    type: 'CREDIT_CARD',
                    name: 'Card',
                  },
                },
              },
              errors: [],
            },
          },
        },
      })
    }

    if (op === 'CreateOrder' || query.includes('mutation CreateOrder')) {
      stats.createOrderCalls += 1
      orderCreated = true
      return route.fulfill({
        json: {
          data: {
            createOrder: {
              __typename: 'CreateOrderResponse',
              success: true,
              order: {
                __typename: 'Order',
                id: orderId,
                orderNumber: orderId,
                customerEmail: 'anna@example.com',
                status: 'CONFIRMED',
                totals: {
                  __typename: 'OrderTotals',
                  subtotal: MONEY(10000),
                  tax: MONEY(0),
                  shipping: MONEY(0),
                  total: MONEY(0),
                },
                createdAt: '2026-12-26T00:00:00Z',
              },
              errors: [],
            },
          },
        },
      })
    }

    if (op === 'GetOrder' || query.includes('query GetOrder')) {
      stats.getOrderCalls += 1
      return route.fulfill({
        json: { data: { order: buildMockOrder(orderId) } },
      })
    }

    return route.fulfill({ json: { data: {} } })
  })

  return stats
}

async function fillStep1(page: Page) {
  await page.locator('#firstName').fill('Anna')
  await page.locator('#lastName').fill('Kovács')
  await page.locator('#email').fill('anna@example.com')
  await page.locator('#phone').fill('+36301234567')
  await page.getByRole('button', { name: /Tovább a szállításhoz|Continue to Shipping/i }).click()
  await expect(page).toHaveURL(/step=shipping/)
}

async function selectFoxPostAndFillBilling(page: Page) {
  const foxpostTrigger = page.locator('section').getByRole('combobox')
  await expect(foxpostTrigger).toBeEnabled()
  await foxpostTrigger.click()
  await page.getByRole('option', { name: /E2E Test Pickup Point/i }).click()
  await page.locator('#billingAddress1').fill('Váci utca 10.')
  await page.locator('#billingCity').fill('Budapest')
  await page.locator('#billingZip').fill('1052')
}

async function assertNoMobileOverflow(page: Page, containerSelector: string) {
  const result = await page.evaluate((selector) => {
    const docOverflow = document.documentElement.scrollWidth > window.innerWidth + 1
    const container = document.querySelector(selector) || document.body
    const buttons = Array.from(container.querySelectorAll('button')).filter((btn) => {
      const rect = btn.getBoundingClientRect()
      const style = window.getComputedStyle(btn)
      return rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden'
    })

    const clippedButtons = buttons
      .map((btn) => {
        const r = btn.getBoundingClientRect()
        return { text: btn.innerText.trim(), left: r.left, right: r.right, width: window.innerWidth }
      })
      .filter((r) => r.left < -1 || r.right > window.innerWidth + 1)

    const overlappingPairs: Array<[string, string]> = []
    for (let i = 0; i < buttons.length; i++) {
      const a = buttons[i].getBoundingClientRect()
      for (let j = i + 1; j < buttons.length; j++) {
        const b = buttons[j].getBoundingClientRect()
        const horizOverlap = Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1
        const vertOverlap = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1
        if (horizOverlap && vertOverlap) {
          overlappingPairs.push([buttons[i].innerText.trim(), buttons[j].innerText.trim()])
        }
      }
    }

    return {
      docOverflow,
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      clippedButtons,
      overlappingPairs,
    }
  }, containerSelector)

  expect(result.docOverflow, `scrollWidth=${result.scrollWidth} innerWidth=${result.innerWidth}`).toBe(false)
  expect(result.clippedButtons, `clipped buttons: ${JSON.stringify(result.clippedButtons)}`).toEqual([])
  expect(result.overlappingPairs, `overlapping buttons: ${JSON.stringify(result.overlappingPairs)}`).toEqual([])
}

test.describe('checkout regression suite', () => {
  test('order placement navigates to order-confirmation and never shows empty cart', async ({ page }) => {
    const stats = await setupCheckoutMocks(page)

    await page.goto('/checkout')
    await expect(page.locator('#firstName')).toBeVisible()
    await fillStep1(page)

    await selectFoxPostAndFillBilling(page)
    await page.getByRole('button', { name: /Tovább a fizetéshez|Continue to Payment/i }).click()
    await expect(page).toHaveURL(/step=payment/)

    await page.getByRole('button', { name: /Megrendelés leadása|Complete Order/i }).click()

    await expect(page).toHaveURL(new RegExp(`/order-confirmation\\?order_id=${ORDER_ID}`), {
      timeout: 30_000,
    })
    await expect(page.getByText('Order Confirmed!')).toBeVisible()
    await expect(page.getByText(ORDER_ID).first()).toBeVisible()

    // Ensure no late replaceState/refresh snaps the user back to /checkout?step=info.
    await page.waitForTimeout(1500)
    await expect(page).toHaveURL(new RegExp(`/order-confirmation\\?order_id=${ORDER_ID}`))
    await expect(page.locator('main').getByText(/A kosarad üres|Your cart is empty/i)).toHaveCount(0)

    expect(stats.processPaymentCalls).toBe(1)
    expect(stats.createOrderCalls).toBe(1)
    expect(stats.getOrderCalls).toBeGreaterThanOrEqual(1)

    const storageState = await page.evaluate(() => ({
      draft: window.localStorage.getItem('pishop:checkout_draft:v1'),
      cartId: window.localStorage.getItem('pishop_cart_id'),
    }))
    expect(storageState.draft).toBeNull()
    expect(storageState.cartId).toBeNull()
  })

  test('redirect return (?complete_checkout) navigates to order-confirmation and never shows empty cart', async ({
    page,
  }) => {
    await setupCheckoutMocks(page)

    await page.goto(`/checkout?complete_checkout=${CHECKOUT_SESSION_ID}`)
    await expect(page).toHaveURL(new RegExp(`/order-confirmation\\?order_id=${ORDER_ID}`), {
      timeout: 30_000,
    })
    await expect(page.getByText('Order Confirmed!')).toBeVisible()
    await page.waitForTimeout(1500)
    await expect(page).toHaveURL(new RegExp(`/order-confirmation\\?order_id=${ORDER_ID}`))
    await expect(page.locator('main').getByText(/A kosarad üres|Your cart is empty/i)).toHaveCount(0)
  })

  test('redirect return (?stripe_session_id) navigates to order-confirmation and never shows empty cart', async ({
    page,
  }) => {
    await setupCheckoutMocks(page)
    await page.addInitScript(
      ({ key, checkoutSessionId, stripeSessionId }) => {
        window.sessionStorage.setItem(
          key,
          JSON.stringify({ checkoutSessionId, stripeSessionId }),
        )
      },
      {
        key: 'pishop:pending_checkout_redirect',
        checkoutSessionId: CHECKOUT_SESSION_ID,
        stripeSessionId: STRIPE_SESSION_ID,
      },
    )
    await page.goto(`/checkout?stripe_session_id=${STRIPE_SESSION_ID}`)
    await expect(page).toHaveURL(new RegExp(`/order-confirmation\\?order_id=${ORDER_ID}`), {
      timeout: 30_000,
    })
    await expect(page.getByText('Order Confirmed!')).toBeVisible()
    await page.waitForTimeout(1500)
    await expect(page).toHaveURL(new RegExp(`/order-confirmation\\?order_id=${ORDER_ID}`))
    await expect(page.locator('main').getByText(/A kosarad üres|Your cart is empty/i)).toHaveCount(0)
  })

  test('checkout steps persist across page reloads and sticky step navigation works', async ({ page }) => {
    const stats = await setupCheckoutMocks(page)

    await page.goto('/checkout')
    await expect(page.locator('#firstName')).toBeVisible()
    await fillStep1(page)

    // Reload on step 2 -> persists step 2 and step 1 values
    await page.reload()
    await expect(page).toHaveURL(/step=shipping/)
    await expect(page.locator('section').getByRole('combobox')).toBeVisible()

    // Click step 1 in sticky nav -> shows saved contact values
    const stepNav = page.locator('nav[aria-label="Checkout"], nav[aria-label="Pénztár"]')
    await stepNav.getByRole('button', { name: /Adatok|Information/i }).click()
    await expect(page).toHaveURL(/step=info/)
    await expect(page.locator('#firstName')).toHaveValue('Anna')
    await expect(page.locator('#email')).toHaveValue('anna@example.com')

    // Go forward to step 2 -> complete -> step 3
    await page.getByRole('button', { name: /Tovább a szállításhoz|Continue to Shipping/i }).click()
    await expect(page).toHaveURL(/step=shipping/)
    await selectFoxPostAndFillBilling(page)
    await page.getByRole('button', { name: /Tovább a fizetéshez|Continue to Payment/i }).click()
    await expect(page).toHaveURL(/step=payment/)
    const callsBeforeReload = stats.createCheckoutCalls

    // Reload on step 3 -> stays on step 3 and auto-restores checkout session
    await page.reload()
    await expect(page).toHaveURL(/step=payment/)
    await expect(page.getByRole('button', { name: /Megrendelés leadása|Complete Order/i })).toBeVisible({
      timeout: 30_000,
    })
    expect(stats.createCheckoutCalls).toBeGreaterThan(callsBeforeReload)
  })

  test('mobile viewport (375x812) has zero horizontal overflow, no clipped/overlapping buttons, and usable checkboxes across checkout and order confirmation', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 })
    const longOrderId = 'ORD-6b2f26efa1cb099a1d1fdbbb-MOBILE'
    await setupCheckoutMocks(page, { orderId: longOrderId })

    await page.goto('/checkout')
    await expect(page.locator('#firstName')).toBeVisible()
    await assertNoMobileOverflow(page, 'section')
    await fillStep1(page)

    // Switch to DPD home delivery to verify checkbox usability
    await page.getByRole('radio').nth(2).click()
    const checkbox = page.getByRole('checkbox').first()
    await expect(checkbox).toBeVisible()
    const initialChecked = await checkbox.getAttribute('aria-checked')
    await checkbox.click()
    await expect(checkbox).toHaveAttribute(
      'aria-checked',
      initialChecked === 'true' ? 'false' : 'true',
    )
    await checkbox.click()
    await expect(checkbox).toHaveAttribute('aria-checked', initialChecked || 'true')

    await page.locator('#shippingAddress1').fill('Andrássy út 1.')
    await page.locator('#shippingCity').fill('Budapest')
    await page.locator('#shippingProvince').fill('Pest')
    await page.locator('#shippingZip').fill('1061')
    await assertNoMobileOverflow(page, 'section')

    // Switch back to FoxPost and verify dropdown width stays within mobile viewport
    await page.getByRole('radio').first().click()
    const foxpostTrigger = page.locator('section').getByRole('combobox')
    await expect(foxpostTrigger).toBeEnabled()
    await foxpostTrigger.click()
    const listboxRect = await page.getByRole('listbox').boundingBox()
    expect(listboxRect).not.toBeNull()
    expect(listboxRect!.x).toBeGreaterThanOrEqual(-1)
    expect(listboxRect!.x + listboxRect!.width).toBeLessThanOrEqual(376)
    await page.getByRole('option', { name: /E2E Test Pickup Point/i }).click()

    await page.locator('#billingAddress1').fill('Váci utca 10.')
    await page.locator('#billingCity').fill('Budapest')
    await page.locator('#billingZip').fill('1052')
    await assertNoMobileOverflow(page, 'section')

    await page.getByRole('button', { name: /Tovább a fizetéshez|Continue to Payment/i }).click()
    await expect(page).toHaveURL(/step=payment/)
    const completeBtn = page.getByRole('button', { name: /Megrendelés leadása|Complete Order/i })
    await expect(completeBtn).toBeVisible()
    await assertNoMobileOverflow(page, 'section')

    await completeBtn.click()
    await expect(page).toHaveURL(new RegExp(`/order-confirmation\\?order_id=${longOrderId}`), {
      timeout: 30_000,
    })
    await expect(page.getByText('Order Confirmed!')).toBeVisible()
    await assertNoMobileOverflow(page, 'main')
  })

  test('included VAT and shipping cost switching update order summary cleanly and clear stale pickup point', async ({
    page,
  }) => {
    const stats = await setupCheckoutMocks(page, { discountAmount: 0 })

    await page.goto('/checkout')
    await expect(page.locator('#firstName')).toBeVisible()

    // Included 27% VAT is visible and NOT added on top of subtotal (10 000 Ft)
    const main = page.getByRole('main')
    await expect(main.getByText(/ÁFA \(tartalmazza\)|VAT \(included\)/i)).toBeVisible()
    await expect(main.getByText(/2[\s\u00a0]?126\s*Ft/)).toBeVisible()
    await expect(main.getByText(/10[\s\u00a0]000\s*Ft/).first()).toBeVisible()

    await fillStep1(page)

    // Default FoxPost shipping shows Free/Ingyenes in the summary row
    await expect(main.getByText(/Ingyenes|Free/i).first()).toBeVisible()
    await selectFoxPostAndFillBilling(page)

    // Switch to DPD Pickup and verify stale FoxPost locker ID is NOT sent
    const beforeDpdPickup = stats.setShippingInputs.length
    await main.getByRole('radio').nth(1).click()
    await expect.poll(() => stats.setShippingInputs.length).toBeGreaterThan(beforeDpdPickup)
    const dpdPickupCall = stats.setShippingInputs[stats.setShippingInputs.length - 1]
    expect(dpdPickupCall.methodId).toBe('dpd-pickup')
    expect(dpdPickupCall.destination?.pickupPoint).toBeUndefined()
    await expect(main.getByText(/1[\s\u00a0]?290\s*Ft/).first()).toBeVisible()
    await expect(main.getByText(/11[\s\u00a0]290\s*Ft/)).toBeVisible()

    // Switch to DPD Home Delivery -> 1 990 Ft, total 11 990 Ft
    await main.getByRole('radio').nth(2).click()
    await expect(main.getByText(/1[\s\u00a0]?990\s*Ft/).first()).toBeVisible()
    await expect(main.getByText(/11[\s\u00a0]990\s*Ft/)).toBeVisible()

    // Switch to FoxPost Home Delivery -> 1 990 Ft, total 11 990 Ft
    await main.getByRole('radio').nth(3).click()
    await expect(main.getByText(/1[\s\u00a0]?990\s*Ft/).first()).toBeVisible()
    await expect(main.getByText(/11[\s\u00a0]990\s*Ft/)).toBeVisible()

    // Navigate directly to order confirmation to verify included VAT label renders cleanly
    await page.goto(`/order-confirmation?order_id=${ORDER_ID}`)
    await expect(main.getByText('Order Confirmed!')).toBeVisible()
    await expect(main.getByText('VAT (included)')).toBeVisible()
    await expect(main.getByText(/2[\s\u00a0]?126\s*Ft/)).toBeVisible()
  })
})

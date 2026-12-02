import { expect, test, type Page } from '@playwright/test'

/**
 * Full guest checkout:
 *   browse → add to cart → change quantity → remove → checkout →
 *   shipping method + pickup point + delivery address → invoicing data →
 *   card payment (Stripe test card) → order confirmation → order tracking.
 *
 * Requires the real backend (pi-shop-api) with Stripe test keys. See
 * playwright.config.ts for the prerequisites.
 */

const CARD_NUMBER = '4242 4242 4242 4242'
const CARD_EXPIRY = '12 / 34'
const CARD_CVC = '123'

// Deterministic FoxPost pickup point so the test does not depend on the CDN.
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

async function addProductToCart(page: Page, index: number) {
  const tile = page.locator('.scaled-product-tile').nth(index)
  await expect(tile).toBeVisible()
  await tile.hover()
  await tile.getByRole('button', { name: 'Add to cart' }).click()
}

async function fillStripeCard(page: Page) {
  const deadline = Date.now() + 45_000

  while (Date.now() < deadline) {
    for (const frame of page.frames()) {
      const numberInput = frame.locator('input[name="number"]')
      if ((await numberInput.count()) === 0) continue

      await numberInput.fill(CARD_NUMBER)
      await frame.locator('input[name="expiry"]').fill(CARD_EXPIRY)
      await frame.locator('input[name="cvc"]').fill(CARD_CVC)

      // Some Payment Element layouts ask for the cardholder's postal code.
      const postal = frame.locator('input[name="postalCode"], input[name="postal-code"]')
      if ((await postal.count()) > 0) {
        await postal.first().fill('1067')
      }
      return
    }

    await page.waitForTimeout(500)
  }

  throw new Error('Stripe Payment Element iframe with a card number input was not found')
}

test.describe('complete guest order', () => {
  test('browse, cart, checkout, pay and track the order', async ({ page }) => {
    const email = `e2e-${Date.now()}@example.com`

    // Deterministic pickup-point data for the FoxPost selector.
    await page.route('https://cdn.foxpost.hu/foxplus.json', (route) =>
      route.fulfill({ json: FOXPOST_FIXTURE }),
    )

    // ── Browse and add two products ────────────────────────────────────────
    await page.goto('/collections/all')
    await expect(page.locator('.scaled-product-tile').first()).toBeVisible()

    await addProductToCart(page, 0)
    await addProductToCart(page, 1)

    // ── Cart: change quantity and remove one line ─────────────────────────
    await page.goto('/cart')
    await expect(page.getByRole('link', { name: 'Proceed to Checkout' })).toBeVisible()

    const quantityInputs = page.getByLabel('Quantity')
    await expect(quantityInputs).toHaveCount(2)

    await page.getByRole('button', { name: 'Increase quantity' }).first().click()
    await expect(quantityInputs.first()).toHaveValue('2')

    await page.getByRole('button', { name: 'Remove item' }).last().click()
    await expect(page.getByLabel('Quantity')).toHaveCount(1)

    await page.getByRole('link', { name: 'Proceed to Checkout' }).click()
    await expect(page).toHaveURL(/\/checkout/)

    // ── Step 1: contact information ───────────────────────────────────────
    await page.getByLabel('First Name').fill('E2E')
    await page.getByLabel('Last Name').fill('Tester')
    await page.getByLabel('Email Address').fill(email)
    await page.getByLabel('Phone Number').fill('+36 30 123 4567')
    await page.getByRole('button', { name: 'Continue to Shipping' }).click()

    // ── Step 2: shipping method, delivery address, pickup point ──────────
    await expect(page.getByText('Choose Shipping Method')).toBeVisible()

    // First exercise the home-delivery address fields…
    await page.locator('input[name="shippingMethod"][value="mpl"]').check()
    await page.getByLabel('Address Line 1').fill('Andrássy út 1.')
    await page.getByLabel('City').fill('Budapest')
    await page.getByLabel('State/Province').fill('Pest')
    await page.getByLabel('ZIP Code').fill('1061')

    // …then switch to a parcel-box method and pick a pickup point.
    await page.locator('input[name="shippingMethod"][value="foxpost"]').check()
    await page.getByRole('combobox').click()
    await page.getByRole('option', { name: /E2E Test Pickup Point/ }).click()

    // ── Invoicing data ────────────────────────────────────────────────────
    await page.getByLabel('Company name (optional)').fill('E2E Test Kft.')
    await page.getByLabel('Tax number / VAT ID (optional)').fill('12345678-1-42')
    await page.getByLabel('Billing address line 1').fill('Váci utca 10.')
    await page.getByLabel('City').last().fill('Budapest')
    await page.getByLabel('ZIP Code').last().fill('1052')

    await page.getByRole('button', { name: 'Continue to Payment' }).click()

    // ── Step 3: payment method + card ─────────────────────────────────────
    await expect(page.getByText('Payment Method')).toBeVisible()
    await expect(page.locator('input[name="paymentMethod"]').first()).toBeChecked()

    // Wait for the PaymentIntent to be created and the Element to mount.
    await expect(page.locator('iframe').first()).toBeVisible({ timeout: 45_000 })
    await fillStripeCard(page)

    await page.getByRole('button', { name: 'Complete Order' }).click()

    // ── Order confirmation ────────────────────────────────────────────────
    await expect(page).toHaveURL(/\/order-confirmation/, { timeout: 60_000 })
    await expect(page.getByText('Order Confirmed!')).toBeVisible()

    // ── Order tracking (server-verified email lookup) ─────────────────────
    await page.getByRole('link', { name: 'Track this order' }).click()
    await expect(page).toHaveURL(/\/order-tracking/)

    const orderNumber = await page.getByLabel('Order number').inputValue()
    expect(orderNumber.length).toBeGreaterThan(0)

    await page.getByLabel('Email address').fill(email)
    await page.getByRole('button', { name: 'Track Order' }).click()

    await expect(page.getByText(new RegExp(`Order #\\s*${orderNumber}`))).toBeVisible()
  })
})

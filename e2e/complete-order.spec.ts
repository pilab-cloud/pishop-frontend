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
  await tile.getByRole('button', { name: /Add to cart|Kosárba/i }).click()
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
    const integrationErrors: string[] = []

    page.on('pageerror', (err) => {
      if (/IntegrationError|returnUrl/i.test(err.message)) {
        integrationErrors.push(err.message)
      }
    })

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
    await expect(
      page.getByRole('link', { name: /Proceed to Checkout|Tovább a pénztárhoz/i }),
    ).toBeVisible()

    const quantityInputs = page.getByLabel(/Quantity|Mennyiség/i)
    await expect(quantityInputs).toHaveCount(2)

    await page.getByRole('button', { name: /Increase quantity|Mennyiség növelése/i }).first().click()
    await expect(quantityInputs.first()).toHaveValue('2')

    await page.getByRole('button', { name: /Remove item|Tétel eltávolítása/i }).last().click()
    await expect(page.getByLabel(/Quantity|Mennyiség/i)).toHaveCount(1)

    await page.getByRole('link', { name: /Proceed to Checkout|Tovább a pénztárhoz/i }).click()
    await expect(page).toHaveURL(/\/checkout/)

    // ── Step 1: contact information ───────────────────────────────────────
    await page.locator('#firstName').fill('E2E')
    await page.locator('#lastName').fill('Tester')
    await page.locator('#email').fill(email)
    await page.locator('#phone').fill('+36 30 123 4567')
    await page.getByRole('button', { name: /Continue to Shipping|Tovább a szállításhoz/i }).click()

    // ── Step 2: shipping method, delivery address, pickup point ──────────
    await expect(page).toHaveURL(/step=shipping/)

    // First exercise home-delivery address fields via Radix radio…
    await page.getByRole('radio').nth(2).click()
    await page.locator('#shippingAddress1').fill('Andrássy út 1.')
    await page.locator('#shippingCity').fill('Budapest')
    await page.locator('#shippingProvince').fill('Pest')
    await page.locator('#shippingZip').fill('1061')

    // …then switch to FoxPost parcel box and pick a pickup point.
    await page.getByRole('radio').first().click()
    const foxpostTrigger = page.locator('section').getByRole('combobox')
    await expect(foxpostTrigger).toBeEnabled()
    await foxpostTrigger.click()
    await page.getByRole('option', { name: /E2E Test Pickup Point/ }).click()

    // ── Invoicing data ────────────────────────────────────────────────────
    await page.locator('#billingCompany').fill('E2E Test Kft.')
    await page.locator('#billingTaxId').fill('12345678-1-42')
    await page.locator('#billingAddress1').fill('Váci utca 10.')
    await page.locator('#billingCity').fill('Budapest')
    await page.locator('#billingZip').fill('1052')

    await page.getByRole('button', { name: /Continue to Payment|Tovább a fizetéshez/i }).click()

    // ── Step 3: payment method + card ─────────────────────────────────────
    await expect(page).toHaveURL(/step=payment/)
    await expect(page.getByRole('radio').first()).toBeChecked()

    // Wait for the Checkout Session to be created and the Element to mount.
    await expect(page.locator('iframe').first()).toBeVisible({ timeout: 45_000 })
    await fillStripeCard(page)

    await page.getByRole('button', { name: /Complete Order|Megrendelés leadása/i }).click()

    // ── Order confirmation ────────────────────────────────────────────────
    await expect(page).toHaveURL(/\/order-confirmation\?order_id=/, { timeout: 60_000 })
    await expect(page.getByText('Order Confirmed!')).toBeVisible()
    await page.waitForTimeout(1500)
    await expect(page).toHaveURL(/\/order-confirmation\?order_id=/)
    await expect(page.locator('main').getByText(/A kosarad üres|Your cart is empty/i)).toHaveCount(0)
    expect(integrationErrors).toEqual([])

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

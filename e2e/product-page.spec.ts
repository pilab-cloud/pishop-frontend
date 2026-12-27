import { expect, test } from '@playwright/test'

const BASE_URL = process.env.E2E_BASE_URL || 'http://localhost:3001'
const LAPTOP_SLUG =
  'laptop-lenovo-thinkpad-x1-extreme-gen-5-nvidia-geforce-rtx-3050-ti-4gb-15241099'
const PRODUCT_PATH = `/product/${LAPTOP_SLUG}`

test.use({ baseURL: BASE_URL })

function createMockCart() {
  return {
    id: 'e2e-product-cart',
    sessionId: 'e2e-product-session',
    items: [
      {
        id: 'line-1',
        productId: 'd0176b98-6bde-41d0-86ca-1c71cb59f056',
        variantId: null,
        quantity: 1,
        unitPrice: { amount: 414990, currencyCode: 'HUF' },
        totalPrice: { amount: 414990, currencyCode: 'HUF' },
        taxRate: 0.27,
        taxAmount: { amount: 88226, currencyCode: 'HUF' },
        product: {
          id: 'd0176b98-6bde-41d0-86ca-1c71cb59f056',
          slug: LAPTOP_SLUG,
          name: 'Lenovo ThinkPad X1 Extreme Gen 5 (NVIDIA GeForce RTX 3050 Ti 4GB)',
          sku: 'FURBIFY-15241099',
          basePrice: { amount: 414990, currencyCode: 'HUF' },
          images: [],
        },
        variant: null,
      },
    ],
    totals: {
      subtotal: { amount: 414990, currencyCode: 'HUF' },
      discount: { amount: 0, currencyCode: 'HUF' },
      shipping: { amount: 0, currencyCode: 'HUF' },
      tax: { amount: 88226, currencyCode: 'HUF' },
      total: { amount: 414990, currencyCode: 'HUF' },
    },
    appliedCoupons: [],
    appliedGiftCards: [],
    shipping: null,
    itemCount: 1,
    totalQuantity: 1,
    createdAt: '2026-12-26T00:00:00Z',
    updatedAt: '2026-12-26T00:00:00Z',
  }
}

test.describe('product page regression suite', () => {
  test('mobile viewport (375x812) renders clean layout, zero overflow, and filtered specs', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 })
    await page.goto(PRODUCT_PATH)

    const main = page.getByRole('main')
    await expect(main.getByRole('heading', { level: 1 })).toContainText(
      /Lenovo ThinkPad X1 Extreme Gen 5/i,
    )

    // Verify no horizontal overflow on mobile
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth)
    expect(scrollWidth).toBeLessThanOrEqual(376)

    // Current price, compare-at price, VAT included note, and short summary
    await expect(main.getByText(/414[\s\u00a0]990\s*Ft/).first()).toBeVisible()
    await expect(main.getByText(/471[\s\u00a0]990\s*Ft/).first()).toBeVisible()
    await expect(main.getByText(/27%\s*(VAT|ÁFA)/i)).toBeVisible()
    await expect(main.getByText(/i7-12700H.*32GB DDR5/i).first()).toBeVisible()

    // Verify action controls fit within viewport, do not overlap, and stay single-line
    const addToCartBtn = main.getByRole('button', { name: /Add to cart|Kosárba/i })
    const buyNowBtn = main.getByRole('button', { name: /Buy now|Azonnali vásárlás/i })
    const wishlistBtn = main.getByRole('button', {
      name: /Add to wishlist|Remove from wishlist|Kívánságlist/i,
    })
    const decreaseBtn = main.getByRole('button', { name: /Decrease quantity|Mennyiség csökkentése/i })
    const increaseBtn = main.getByRole('button', { name: /Increase quantity|Mennyiség növelése/i })

    for (const locator of [addToCartBtn, buyNowBtn, wishlistBtn, decreaseBtn, increaseBtn]) {
      await expect(locator).toBeVisible()
      const box = await locator.boundingBox()
      expect(box).not.toBeNull()
      expect(box!.x).toBeGreaterThanOrEqual(-1)
      expect(box!.x + box!.width).toBeLessThanOrEqual(376)
      expect(box!.height).toBeLessThanOrEqual(56)
    }

    const incBox = await increaseBtn.boundingBox()
    const addBox = await addToCartBtn.boundingBox()
    expect(incBox!.x + incBox!.width).toBeLessThanOrEqual(addBox!.x + 1)

    const buyBox = await buyNowBtn.boundingBox()
    const wishBox = await wishlistBtn.boundingBox()
    expect(buyBox!.x + buyBox!.width).toBeLessThanOrEqual(wishBox!.x + 1)

    // Switch to Specification tab and ensure internal keys do not leak
    await main.getByRole('tab', { name: /Specification|Műszaki adatok/i }).click()
    await expect(main.getByText(/Intel® Core™ i7-12700H/i).first()).toBeVisible()
    await expect(main.getByText(/32GB DDR5/i).first()).toBeVisible()

    const mainText = await main.innerText()
    expect(mainText).not.toMatch(/lowStockThreshold/i)
    expect(mainText).not.toMatch(/trackInventory/i)

    const specScrollWidth = await page.evaluate(() => document.documentElement.scrollWidth)
    expect(specScrollWidth).toBeLessThanOrEqual(376)
  })

  test('desktop viewport (1280x800) separates short summary from full description and awaits add-to-cart on Buy now', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 })

    const addToCartCalls: Array<{ quantity?: number }> = []
    await page.route('**/api/storefront/graphql', async (route) => {
      const body = route.request().postDataJSON() as {
        operationName?: string
        query?: string
        variables?: { input?: { quantity?: number } }
      }
      const opName = body.operationName || ''
      const query = body.query || ''

      if (opName === 'AddToCart' || query.includes('addToCart')) {
        addToCartCalls.push({ quantity: body.variables?.input?.quantity })
        const mockCart = createMockCart()
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            data: {
              addToCart: {
                success: true,
                cart: mockCart,
                item: mockCart.items[0],
                errors: [],
              },
            },
          }),
        })
        return
      }

      if (opName === 'GetCart' || opName === 'CreateCart' || query.includes('createCart')) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            data:
              opName === 'CreateCart' || query.includes('createCart')
                ? { createCart: { success: true, cart: createMockCart(), errors: [] } }
                : { cart: createMockCart() },
          }),
        })
        return
      }

      await route.continue()
    })

    await page.goto(PRODUCT_PATH)
    const main = page.getByRole('main')

    // Hero buy-box renders concise short summary, NOT the long spec dump
    const heroDescription = main.locator('[itemprop="description"]')
    await expect(heroDescription).toBeVisible()
    await expect(heroDescription).toContainText(/i7-12700H.*32GB DDR5/i)
    await expect(heroDescription).not.toContainText(/Műszaki adatok/i)

    // Overview tab renders the formatted multi-line long description with bullet items
    const overviewPanel = main.getByRole('tabpanel')
    await expect(overviewPanel).toContainText(/Műszaki adatok/i)
    await expect(overviewPanel.getByRole('listitem').first()).toBeVisible()

    // Click Add to cart -> calls mocked AddToCart with quantity 1
    await main.getByRole('button', { name: /Add to cart|Kosárba/i }).click()
    await expect.poll(() => addToCartCalls.length).toBe(1)
    expect(addToCartCalls[0].quantity).toBe(1)

    // Click Buy now -> awaits AddToCart before navigating to /checkout
    await main.getByRole('button', { name: /Buy now|Azonnali vásárlás/i }).click()
    await expect.poll(() => addToCartCalls.length).toBe(2)
    await expect(page).toHaveURL(/\/checkout/)
  })
})

import { expect, test } from '@playwright/test'

const BASE_URL = process.env.E2E_BASE_URL || 'http://localhost:3001'
const COLLECTION_PATH = '/collections/laptops'

test.use({ baseURL: BASE_URL })

test.describe('collection filtering and pagination', () => {
  test('desktop (1280x800) shows dynamic property facets, supports multi-select filtering, chips, and pagination', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto(COLLECTION_PATH)

    const main = page.getByRole('main')
    const aside = main.locator('aside')
    await expect(aside).toBeVisible()

    // Price range and availability should always be visible
    await expect(aside.getByRole('heading', { name: /Price range|Ártartomány/i })).toBeVisible()
    await expect(aside.getByRole('heading', { name: /Availability|Elérhetőség/i })).toBeVisible()

    // At least one dynamic property facet section button should render
    const propertyToggles = aside.locator('button[aria-expanded]')
    await expect(propertyToggles.first()).toBeVisible()

    // Result range indicator should reflect paginated results
    await expect(main.getByText(/1–\d+\s*(\/|of)\s*\d+/i)).toBeVisible()

    // Click first available checkbox inside the dynamic property section
    const firstPropertySection = aside.locator('section').filter({ has: page.locator('button[aria-expanded]') }).first()
    const firstCheckbox = firstPropertySection.getByRole('checkbox').first()
    await firstCheckbox.click()
    await expect(page).toHaveURL(/pf_/)

    // Active filter chip bar should appear with clear all button
    await expect(main.getByRole('button', { name: /Clear all|Összes törlése/i })).toBeVisible()

    // If a second checkbox exists in the same property, multi-select OR should keep it visible
    const checkboxCount = await firstPropertySection.getByRole('checkbox').count()
    if (checkboxCount > 1) {
      await firstPropertySection.getByRole('checkbox').nth(1).click()
      await expect.poll(() => new URL(page.url()).searchParams.getAll(
        Array.from(new URL(page.url()).searchParams.keys()).find((k) => k.startsWith('pf_')) || '',
      ).length).toBeGreaterThanOrEqual(2)
    }

    // Clear all filters restores base collection URL
    await main.getByRole('button', { name: /Clear all|Összes törlése/i }).click()
    await expect(page).toHaveURL(new RegExp(`${COLLECTION_PATH}$`))

    // Pagination preserves page state when moving to page 2
    const nextLink = main.getByRole('link', { name: /Next|Következő/i })
    if (await nextLink.isVisible()) {
      await nextLink.click()
      await expect(page).toHaveURL(/page=2/)
      await expect(main.locator('a[aria-current="page"]')).toHaveText('2')

      // Changing sort resets pagination back to page 1
      await main.getByRole('button', { name: /Price low to high|Ár: növekvő/i }).click()
      await expect(page).toHaveURL(/sort=price_low_to_high/)
      await expect(page).not.toHaveURL(/page=2/)
    }
  })

  test('mobile (375x812) hides desktop sidebar, opens filter drawer, and has no horizontal overflow', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 })
    await page.goto(COLLECTION_PATH)

    const main = page.getByRole('main')
    await expect(main.locator('aside')).toBeHidden()

    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth)
    expect(scrollWidth).toBeLessThanOrEqual(376)

    const filtersBtn = main.getByRole('button', { name: /^(Filters|Szűrők)(\s*\(\d+\))?$/i })
    await expect(filtersBtn).toBeVisible()
    await filtersBtn.click()

    const dialog = page.getByRole('dialog', { name: /Filters|Szűrők/i })
    await expect(dialog).toBeVisible()
    await expect(dialog.getByRole('button', { name: /Show \d+ product|\d+ termék mutatása/i })).toBeVisible()

    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
  })
})

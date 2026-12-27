import { expect, test } from '@playwright/test'

const BASE_URL = process.env.E2E_BASE_URL || 'http://localhost:3001'

test.use({ baseURL: BASE_URL })

function hasOverlap(
  a: { x: number; y: number; width: number; height: number },
  b: { x: number; y: number; width: number; height: number },
): boolean {
  const overlapX = Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x))
  const overlapY = Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y))
  return overlapX > 0 && overlapY > 0
}

test.describe('landing page mobile menu, cart drawer, and hero', () => {
  test('mobile (375x812) header, menu drawer, cart close icon, and hero layout', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 })
    await page.goto('/')

    // Dismiss consent banner if present so bottom viewport measurements stay clean
    const consentDialog = page.locator('[role="dialog"]').filter({
      hasText: /cookies|süti/i,
    })
    if (await consentDialog.isVisible().catch(() => false)) {
      await consentDialog.getByRole('button').last().click()
    }

    // No horizontal overflow
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth)
    expect(scrollWidth).toBeLessThanOrEqual(376)

    // #mobile-header visible, compact, contains linked logo, search, account, and in-header cart button
    const mobileHeader = page.locator('#mobile-header')
    await expect(mobileHeader).toBeVisible()
    const headerBox = await mobileHeader.boundingBox()
    expect(headerBox).not.toBeNull()
    expect(headerBox!.height).toBeLessThanOrEqual(72)

    await expect(mobileHeader.locator('a[href="/"]')).toBeVisible()
    const cartButton = mobileHeader.getByRole('button', { name: /Open cart|Kosár megnyitása/i })
    await expect(cartButton).toBeVisible()

    // Ensure no floating bottom-right cart FAB exists
    const fixedCartButtons = await page.evaluate(() =>
      Array.from(document.querySelectorAll('button')).filter((btn) => {
        const label = btn.getAttribute('aria-label') || ''
        return /Open cart|Kosár megnyitása/i.test(label) && getComputedStyle(btn).position === 'fixed'
      }).length,
    )
    expect(fixedCartButtons).toBe(0)

    // Open mobile menu
    const menuButton = mobileHeader.getByRole('button', { name: /Open menu|Menü megnyitása/i })
    await menuButton.click()
    const menuDialog = page.getByRole('dialog', { name: /^(Menu|Menü)$/i })
    await expect(menuDialog).toBeVisible()

    // Top-level CMSLink nav items have full-row hit targets
    const homeLink = menuDialog.locator('nav a[href="/"]').first()
    await expect(homeLink).toBeVisible()
    const homeBox = await homeLink.boundingBox()
    expect(homeBox).not.toBeNull()
    expect(homeBox!.width).toBeGreaterThanOrEqual(240)
    expect(homeBox!.height).toBeGreaterThanOrEqual(40)

    // Expanding an accordion reveals child links if any accordion is present
    const accordionButton = menuDialog.locator('nav button[aria-expanded]').first()
    if (await accordionButton.isVisible().catch(() => false)) {
      await accordionButton.click()
      await expect(accordionButton).toHaveAttribute('aria-expanded', 'true')
    }

    // Clicking Home CMSLink closes the mobile menu drawer
    await homeLink.click()
    await expect(menuDialog).toBeHidden()

    // Open mobile cart drawer and check its close button icon is NOT Twitter/X (SiX)
    await cartButton.click()
    const cartDialog = page.getByRole('dialog', { name: /My Cart|Kosaram/i })
    await expect(cartDialog).toBeVisible()

    const closeCartBtn = cartDialog.getByRole('button', { name: /Close cart|Kosár bezárása/i })
    await expect(closeCartBtn).toBeVisible()
    const closeSvgPaths = await closeCartBtn.evaluate((btn) =>
      Array.from(btn.querySelectorAll('svg path')).map((p) => p.getAttribute('d') || ''),
    )
    expect(closeSvgPaths.length).toBeGreaterThan(0)
    for (const d of closeSvgPaths) {
      expect(d).not.toContain('M18.901')
      expect(d).not.toContain('14.234')
    }

    await closeCartBtn.click()
    await expect(cartDialog).toBeHidden()

    // Hero fits above the fold with restrained mobile title size and non-overlapping controls
    const hero = page.locator('main section').first()
    await expect(hero).toBeVisible()
    const heroBox1 = await hero.boundingBox()
    expect(heroBox1).not.toBeNull()
    expect(heroBox1!.height).toBeLessThanOrEqual(520)
    expect(heroBox1!.y + heroBox1!.height).toBeLessThanOrEqual(600)

    const heroTitle = hero.locator('h2').first()
    await expect(heroTitle).toBeVisible()
    const titleFontSize = await heroTitle.evaluate((el) => parseFloat(getComputedStyle(el).fontSize))
    expect(titleFontSize).toBeLessThanOrEqual(28)

    const kickerText = await hero
      .locator('span.tracking-widest')
      .nth(1)
      .textContent()
      .catch(() => '')
    const titleText = (await heroTitle.textContent()) || ''
    if (kickerText && kickerText.trim()) {
      const firstWord = titleText.trim().split(/\s+/)[0]?.toLowerCase()
      expect(kickerText.trim().toLowerCase()).not.toBe(firstWord)
    }

    const tabs = hero.locator('[role="tablist"] [role="tab"]')
    const tabCount = await tabs.count()
    if (tabCount > 1) {
      const ctaBoxes = []
      const detailsLink = hero.getByRole('link', { name: /View Details|Részletek/i })
      const buyLink = hero.getByRole('link', { name: /Buy Now|Megveszem/i })
      const dBox = await detailsLink.boundingBox()
      const bBox = await buyLink.boundingBox()
      if (dBox) ctaBoxes.push(dBox)
      if (bBox) ctaBoxes.push(bBox)

      const controlButtons = [
        hero.getByRole('button', { name: /Previous slide|Előző ajánlat/i }),
        hero.getByRole('button', { name: /Next slide|Következő ajánlat/i }),
      ]
      for (let i = 0; i < tabCount; i++) {
        controlButtons.push(tabs.nth(i))
      }

      for (const ctrl of controlButtons) {
        const cBox = await ctrl.boundingBox()
        expect(cBox).not.toBeNull()
        for (const ctaBox of ctaBoxes) {
          expect(hasOverlap(cBox!, ctaBox)).toBe(false)
        }
      }

      // Clicking slide 2 WITHOUT force succeeds and preserves exact hero height
      await tabs.nth(1).click()
      await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true')
      const heroBox2 = await hero.boundingBox()
      expect(heroBox2).not.toBeNull()
      expect(Math.abs(heroBox2!.height - heroBox1!.height)).toBeLessThanOrEqual(1)
    }
  })

  test('tablet (768x1024) uses mobile header with no horizontal overflow', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 })
    await page.goto('/')

    await expect(page.locator('#mobile-header')).toBeVisible()
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth)
    expect(scrollWidth).toBeLessThanOrEqual(769)
  })

  test('desktop (1280x800) shows desktop header and non-overlapping hero', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/')

    await expect(page.locator('#mobile-header')).toBeHidden()
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth)
    expect(scrollWidth).toBeLessThanOrEqual(1281)

    const hero = page.locator('main section').first()
    await expect(hero).toBeVisible()
    const heroBox = await hero.boundingBox()
    expect(heroBox).not.toBeNull()
    expect(heroBox!.height).toBeLessThanOrEqual(600)

    const detailsBox = await hero.getByRole('link', { name: /View Details|Részletek/i }).boundingBox()
    const buyBox = await hero.getByRole('link', { name: /Buy Now|Megveszem/i }).boundingBox()
    const tabs = hero.locator('[role="tablist"] [role="tab"]')
    const tabCount = await tabs.count()
    for (let i = 0; i < tabCount; i++) {
      const tBox = await tabs.nth(i).boundingBox()
      expect(tBox).not.toBeNull()
      if (detailsBox) expect(hasOverlap(tBox!, detailsBox)).toBe(false)
      if (buyBox) expect(hasOverlap(tBox!, buyBox)).toBe(false)
    }
  })
})

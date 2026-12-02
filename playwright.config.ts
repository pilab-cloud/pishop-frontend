import { defineConfig, devices } from '@playwright/test'

/**
 * End-to-end tests for the storefront checkout.
 *
 * Requirements (these tests are *not* hermetic — they exercise the real stack):
 *   - pi-shop-api running and seeded (products, shipping methods, Stripe test keys)
 *   - this frontend running (default http://localhost:3001)
 *   - a Stripe test publishable/secret key pair configured on the backend
 *
 * Run with:  pnpm dev            # or the production server
 *            pnpm test:e2e
 */
export default defineConfig({
  testDir: './e2e',
  timeout: 180_000,
  expect: { timeout: 20_000 },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: process.env.E2E_BASE_URL || 'http://localhost:3001',
    trace: 'retain-on-failure',
    video: 'retain-on-failure',
    screenshot: 'only-on-failure',
    actionTimeout: 20_000,
    navigationTimeout: 60_000,
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
})

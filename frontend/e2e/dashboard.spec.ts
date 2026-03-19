import { expect, test } from '@playwright/test'

test('dashboard and fleet views render', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText('Fleet telemetry command center')).toBeVisible()
  await expect(page.getByText('Live fleet constellation')).toBeVisible()

  await page.getByRole('link', { name: /Fleet Registry/i }).click()
  await expect(page.getByText('Asset search + filtering')).toBeVisible()
})

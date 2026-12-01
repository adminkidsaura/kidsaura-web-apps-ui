import { expect, test } from '@playwright/test'

for (const path of ['/parent/dashboard', '/parent/children', '/parent/settings', '/play', '/learn', '/learn/maths']) {
  test(`${path} is available in demo mode without login`, async ({ page }) => {
    const response = await page.goto(path)
    expect(response?.status()).toBeLessThan(400)
    await expect(page.getByText('DEMO MODE · No account or database connection')).toBeVisible()
    await expect(page).not.toHaveURL(/\/login/)
  })
}

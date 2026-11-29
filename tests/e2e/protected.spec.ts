import { expect, test } from '@playwright/test'

for (const path of ['/parent/dashboard', '/play', '/learn/maths', '/admin/dashboard']) {
  test(`${path} requires login`, async ({ page }) => {
    await page.goto(path)
    await expect(page).toHaveURL(/\/login/)
  })
}

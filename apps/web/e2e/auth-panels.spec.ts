import { expect, test, type Page } from '@playwright/test'

async function loginWithOtp(page: Page, phone: string) {
  await page.goto('/login')
  await page.getByLabel('شماره موبایل').fill(phone)
  await page.getByRole('button', { name: 'دریافت کد تأیید' }).click()
  await expect(page.locator('.auth-dev-code')).toBeVisible()
  await page.getByRole('button', { name: 'درج خودکار' }).click()
  await page.getByRole('button', { name: 'ورود به حساب' }).click()
}

test.describe('احراز هویت و پنل‌ها', () => {
  test('ورود مدیر با OTP و بارگذاری صفحه‌های گزارش‌ها و ممیزی', async ({ page }) => {
    await loginWithOtp(page, '09120000000')
    await expect(page).toHaveURL(/\/admin$/)
    await expect(page.getByRole('heading', { name: 'فضای مدیریت' })).toBeVisible()

    await page.getByRole('link', { name: 'گزارش‌ها' }).click()
    await expect(page).toHaveURL(/\/admin\/reports$/)
    await expect(page.getByRole('heading', { name: 'گزارش‌ها و خروجی‌ها' })).toBeVisible()
    await expect(page.getByText('درآمد ناخالص پرداخت‌شده')).toBeVisible()
    await expect(page.getByRole('tab', { name: 'فاکتورها' })).toBeVisible()

    await page.getByRole('tab', { name: 'فاکتورها' }).click()
    await expect(page.getByRole('button', { name: /خروجی CSV فاکتورها/ })).toBeVisible()

    await page.getByRole('link', { name: 'گزارش ممیزی' }).click()
    await expect(page).toHaveURL(/\/admin\/audit-logs$/)
    await expect(page.getByRole('heading', { name: 'گزارش ممیزی' })).toBeVisible()
  })

  test('ورود مشتری جدید و مشاهده صفحه بازپرداخت‌های پنل مشتری', async ({ page }) => {
    const phone = `0912${String(Date.now()).slice(-7)}`
    await loginWithOtp(page, phone)
    await expect(page).toHaveURL(/\/account$/)
    await expect(page.getByRole('heading', { name: 'پنل مشتریان' })).toBeVisible()

    await page.getByRole('link', { name: 'بازپرداخت‌ها' }).click()
    await expect(page).toHaveURL(/\/account\/refunds$/)
    await expect(page.getByRole('heading', { name: 'بازپرداخت‌ها', level: 2 })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'فهرست درخواست‌ها' })).toBeVisible()
  })

  test('کاربر مهمان به صفحه ورود هدایت می‌شود', async ({ page }) => {
    await page.goto('/admin')
    await expect(page).toHaveURL(/\/login\?redirect=%2Fadmin/)
    await expect(page.getByRole('heading', { name: 'ورود امن با شماره موبایل' })).toBeVisible()
  })
})

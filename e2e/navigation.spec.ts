import { test, expect } from '@playwright/test'

test.describe('Site Navigation', () => {
  test.describe('Public Pages', () => {
    test('should load the login page', async ({ page }) => {
      await page.goto('/login')
      await page.waitForLoadState('networkidle')
      await expect(page).toHaveTitle(/White Panther/i)
    })

    test('should load the register page', async ({ page }) => {
      await page.goto('/register')
      await page.waitForLoadState('networkidle')
      await expect(page).toHaveTitle(/White Panther/i)
    })

    test('should navigate between login and register', async ({ page }) => {
      // Start at login
      await page.goto('/login')
      await page.waitForLoadState('networkidle')
      await expect(page.locator('[data-slot="card-title"]').filter({ hasText: 'Sign In' })).toBeVisible()

      // Go to register
      await page.getByRole('link', { name: 'Register' }).click()
      await page.waitForLoadState('networkidle')
      await expect(page.locator('[data-slot="card-title"]').filter({ hasText: 'Create Account' })).toBeVisible()

      // Go back to login
      await page.getByRole('link', { name: 'Sign in' }).click()
      await page.waitForLoadState('networkidle')
      await expect(page.locator('[data-slot="card-title"]').filter({ hasText: 'Sign In' })).toBeVisible()
    })
  })

  test.describe('Form Accessibility', () => {
    test('login form has proper labels', async ({ page }) => {
      await page.goto('/login')
      await page.waitForLoadState('networkidle')

      // Check labels are properly associated
      const emailInput = page.getByLabel('Email')
      const passwordInput = page.getByLabel('Password')

      await expect(emailInput).toHaveAttribute('type', 'email')
      await expect(passwordInput).toHaveAttribute('type', 'password')
    })

    test('register form has proper labels', async ({ page }) => {
      await page.goto('/register')
      await page.waitForLoadState('networkidle')

      // Check all inputs have proper labels
      await expect(page.getByLabel('Full Name')).toBeVisible()
      await expect(page.getByLabel('Email')).toBeVisible()
      await expect(page.getByLabel('Bar Number')).toBeVisible()
      await expect(page.getByLabel('Password', { exact: true })).toBeVisible()
      await expect(page.getByLabel('Confirm Password')).toBeVisible()
    })

    test('forms have proper button types', async ({ page }) => {
      await page.goto('/login')
      await page.waitForLoadState('networkidle')

      const submitButton = page.getByRole('button', { name: 'Sign In' })
      await expect(submitButton).toHaveAttribute('type', 'submit')
    })
  })
})

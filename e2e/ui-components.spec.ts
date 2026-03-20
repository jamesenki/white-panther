import { test, expect } from '@playwright/test'

test.describe('UI Components', () => {
  test.describe('Card Component', () => {
    test('login card has proper structure', async ({ page }) => {
      await page.goto('/login')
      await page.waitForLoadState('networkidle')

      // Check card structure
      const card = page.locator('[data-slot="card"]').first()
      await expect(card).toBeVisible()

      // Check card header
      await expect(page.locator('[data-slot="card-title"]')).toBeVisible()
      await expect(page.locator('[data-slot="card-description"]')).toBeVisible()
    })
  })

  test.describe('Form Input Components', () => {
    test('inputs accept text input', async ({ page }) => {
      await page.goto('/login')
      await page.waitForLoadState('networkidle')

      const emailInput = page.getByLabel('Email')
      await emailInput.fill('test@example.com')
      await expect(emailInput).toHaveValue('test@example.com')

      const passwordInput = page.getByLabel('Password')
      await passwordInput.fill('testpassword')
      await expect(passwordInput).toHaveValue('testpassword')
    })

    test('password input masks characters', async ({ page }) => {
      await page.goto('/login')
      await page.waitForLoadState('networkidle')

      const passwordInput = page.getByLabel('Password')
      await expect(passwordInput).toHaveAttribute('type', 'password')
    })

    test('inputs have focus states', async ({ page }) => {
      await page.goto('/login')
      await page.waitForLoadState('networkidle')

      const emailInput = page.getByLabel('Email')
      await emailInput.focus()

      // Input should be focused
      await expect(emailInput).toBeFocused()
    })
  })

  test.describe('Button Components', () => {
    test('submit button shows loading state', async ({ page }) => {
      await page.goto('/login')
      await page.waitForLoadState('networkidle')

      const emailInput = page.getByLabel('Email')
      const passwordInput = page.getByLabel('Password')

      await emailInput.fill('test@example.com')
      await passwordInput.fill('password123')

      // Click submit
      await page.getByRole('button', { name: 'Sign In' }).click()

      // Button should show loading state (text changes)
      await expect(page.getByRole('button', { name: /signing in/i })).toBeVisible({ timeout: 5000 })
    })
  })

  test.describe('Select Component', () => {
    test('state selector opens', async ({ page }) => {
      await page.goto('/register')
      await page.waitForLoadState('networkidle')

      const combobox = page.getByRole('combobox')

      // Open dropdown
      await combobox.click()
      await expect(page.getByRole('option', { name: 'California' })).toBeVisible()
    })
  })

  test.describe('Error Message Display', () => {
    test('validation errors appear below inputs', async ({ page }) => {
      await page.goto('/login')
      await page.waitForLoadState('networkidle')

      const emailInput = page.getByLabel('Email')
      await emailInput.fill('invalid')
      await emailInput.blur()

      // Error should appear
      const errorMessage = page.getByText('Please enter a valid email address')
      await expect(errorMessage).toBeVisible({ timeout: 10000 })
    })
  })
})

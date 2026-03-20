import { test, expect } from '@playwright/test'

test.describe('Authentication Flow', () => {
  test.describe('Login Page', () => {
    test('should display login form', async ({ page }) => {
      await page.goto('/login')

      // Wait for page to fully load
      await page.waitForLoadState('networkidle')

      // Check for card title (using data-slot attribute since it's not a semantic heading)
      await expect(page.locator('[data-slot="card-title"]').filter({ hasText: 'Sign In' })).toBeVisible()
      await expect(page.locator('[data-slot="card-description"]').filter({ hasText: 'Access your attorney dashboard' })).toBeVisible()

      // Check form elements
      await expect(page.getByLabel('Email')).toBeVisible()
      await expect(page.getByLabel('Password')).toBeVisible()
      await expect(page.getByRole('button', { name: 'Sign In' })).toBeVisible()

      // Check registration link
      await expect(page.getByText("Don't have an account?")).toBeVisible()
      await expect(page.getByRole('link', { name: 'Register' })).toBeVisible()
    })

    test('should show validation error for invalid email', async ({ page }) => {
      await page.goto('/login')
      await page.waitForLoadState('networkidle')

      await page.getByLabel('Email').fill('invalid-email')
      await page.getByLabel('Email').blur()

      // Check for validation message
      await expect(page.getByText('Please enter a valid email address')).toBeVisible({ timeout: 10000 })
    })

    test('should navigate to register page', async ({ page }) => {
      await page.goto('/login')
      await page.waitForLoadState('networkidle')

      await page.getByRole('link', { name: 'Register' }).click()

      await expect(page).toHaveURL('/register')
      await expect(page.locator('[data-slot="card-title"]').filter({ hasText: 'Create Account' })).toBeVisible()
    })

    test('should show error for invalid credentials', async ({ page }) => {
      await page.goto('/login')
      await page.waitForLoadState('networkidle')

      await page.getByLabel('Email').fill('nonexistent@example.com')
      await page.getByLabel('Password').fill('wrongpassword')
      await page.getByRole('button', { name: 'Sign In' }).click()

      // Wait for error message (could be various error texts)
      await expect(page.locator('.text-red-600, [class*="red"]')).toBeVisible({ timeout: 15000 })
    })
  })

  test.describe('Registration Page', () => {
    test('should display registration form', async ({ page }) => {
      await page.goto('/register')
      await page.waitForLoadState('networkidle')

      // Check page title and description
      await expect(page.locator('[data-slot="card-title"]').filter({ hasText: 'Create Account' })).toBeVisible()
      await expect(page.getByText('Register as an attorney to start reviewing cases')).toBeVisible()

      // Check all form fields
      await expect(page.getByLabel('Full Name')).toBeVisible()
      await expect(page.getByLabel('Email')).toBeVisible()
      await expect(page.getByLabel('Bar Number')).toBeVisible()
      await expect(page.getByLabel('Password', { exact: true })).toBeVisible()
      await expect(page.getByLabel('Confirm Password')).toBeVisible()

      // Check submit button
      await expect(page.getByRole('button', { name: 'Create Account' })).toBeVisible()

      // Check login link
      await expect(page.getByText('Already have an account?')).toBeVisible()
      await expect(page.getByRole('link', { name: 'Sign in' })).toBeVisible()
    })

    test('should validate email format', async ({ page }) => {
      await page.goto('/register')
      await page.waitForLoadState('networkidle')

      await page.getByLabel('Email').fill('invalid-email')
      await page.getByLabel('Email').blur()

      await expect(page.getByText('Please enter a valid email address')).toBeVisible({ timeout: 10000 })
    })

    test('should validate password requirements', async ({ page }) => {
      await page.goto('/register')
      await page.waitForLoadState('networkidle')

      await page.getByLabel('Password', { exact: true }).fill('short')
      await page.getByLabel('Password', { exact: true }).blur()

      await expect(page.getByText('Password must be at least 8 characters')).toBeVisible({ timeout: 10000 })
    })

    test('should navigate to login page', async ({ page }) => {
      await page.goto('/register')
      await page.waitForLoadState('networkidle')

      await page.getByRole('link', { name: 'Sign in' }).click()

      await expect(page).toHaveURL('/login')
      await expect(page.locator('[data-slot="card-title"]').filter({ hasText: 'Sign In' })).toBeVisible()
    })

    test('should have state selector', async ({ page }) => {
      await page.goto('/register')
      await page.waitForLoadState('networkidle')

      // Click to open state selector
      await page.getByRole('combobox').click()

      // Check that states are visible
      await expect(page.getByRole('option', { name: 'California' })).toBeVisible()
      await expect(page.getByRole('option', { name: 'New York' })).toBeVisible()
    })
  })

  test.describe('Unauthenticated Access', () => {
    test('should redirect /dashboard to login when not authenticated', async ({ page }) => {
      await page.goto('/dashboard')

      // Should redirect to login
      await expect(page).toHaveURL(/\/login/, { timeout: 10000 })
    })

    test('should redirect /dashboard/cases to login when not authenticated', async ({ page }) => {
      await page.goto('/dashboard/cases')

      // Should redirect to login
      await expect(page).toHaveURL(/\/login/, { timeout: 10000 })
    })
  })
})

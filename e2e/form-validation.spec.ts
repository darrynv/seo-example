import { test, expect } from '@playwright/test';

test.describe('Form Validation Errors', () => {
  test.describe('Analyze form', () => {
    test('empty submission shows validation error', async ({ page }) => {
      await page.goto('/');
      await page.getByRole('button', { name: 'Analyze' }).click();
      // UrlInputForm normalizes empty → "https://" which fails URL parsing
      await expect(page.getByText('Please enter a valid URL')).toBeVisible();
    });

    test('invalid URL shows error message', async ({ page }) => {
      await page.goto('/');
      await page.getByLabel('URL to analyze').fill('not a url !!!');
      await page.getByRole('button', { name: 'Analyze' }).click();
      // Browser URL constructor is lenient with spaces, so client-side validation
      // passes and server returns "Invalid URL format"
      await expect(page.getByText('Invalid URL format')).toBeVisible({ timeout: 10000 });
    });

    test('error clears when user types', async ({ page }) => {
      await page.goto('/');
      await page.getByRole('button', { name: 'Analyze' }).click();
      await expect(page.getByText('Please enter a valid URL')).toBeVisible();

      await page.getByLabel('URL to analyze').fill('example.com');
      await expect(page.getByText('Please enter a valid URL')).not.toBeVisible();
    });
  });

  test.describe('Compare form', () => {
    test('empty submission shows "Please enter a URL"', async ({ page }) => {
      await page.goto('/compare');
      await page.getByRole('button', { name: 'Compare Pages' }).click();
      await expect(page.getByText('Please enter a URL')).toBeVisible();
    });

    test('missing competitor URL shows "Please enter a competitor URL"', async ({ page }) => {
      await page.goto('/compare');
      await page.getByLabel('Your URL').fill('https://example.com');
      await page.getByRole('button', { name: 'Compare Pages' }).click();
      await expect(page.getByText('Please enter a competitor URL')).toBeVisible();
    });

    test('invalid competitor URL shows error message', async ({ page }) => {
      await page.goto('/compare');
      await page.getByLabel('Your URL').fill('https://example.com');
      await page.getByLabel('Competitor URL').fill('not valid !!!');
      await page.getByRole('button', { name: 'Compare Pages' }).click();
      // Browser URL constructor is lenient, so server-side validation catches it
      await expect(page.getByText('Invalid URL format')).toBeVisible({ timeout: 10000 });
    });
  });
});

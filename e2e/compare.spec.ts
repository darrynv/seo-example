import { test, expect } from '@playwright/test';

test.describe('Competitor Comparison', () => {
  test('full comparison flow with example.com vs www.example.com', async ({ page }) => {
    test.setTimeout(90000);

    // 1. Visit /compare and verify structure
    await page.goto('/compare');
    await expect(page.getByRole('heading', { name: 'Compare Pages' })).toBeVisible();
    await expect(page.getByLabel('Your URL')).toBeVisible();
    await expect(page.getByLabel('Competitor URL')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Compare Pages' })).toBeVisible();

    // 2. Fill both inputs and submit
    await page.getByLabel('Your URL').fill('https://example.com');
    await page.getByLabel('Competitor URL').fill('https://www.example.com');
    await page.getByRole('button', { name: 'Compare Pages' }).click();

    // 3. Assert loading state
    await expect(page.getByRole('button', { name: 'Comparing...' })).toBeVisible();

    // 4. Wait for redirect to /compare/[id]
    await page.waitForURL(/\/compare\/\d+/, { timeout: 60000 });

    // 5. Verify comparison page content
    await expect(page).toHaveURL(/\/compare\/\d+/);
    await expect(page.getByRole('heading', { name: 'Page Comparison' })).toBeVisible();
    await expect(page.getByText('example.com').first()).toBeVisible();
    await expect(page.getByText('Your Score')).toBeVisible();
    await expect(page.getByText('Their Score')).toBeVisible();
    await expect(page.getByText(/\d+ wins/)).toBeVisible();
    await expect(page.getByText(/\d+ losses/)).toBeVisible();

    // 6. Click through all 3 ComparisonDashboard tabs
    await page.getByRole('button', { name: 'Wins & Losses' }).click();
    await page.waitForTimeout(200);

    await page.getByRole('button', { name: 'Element Details' }).click();
    await page.waitForTimeout(200);

    // 7. Verify Element Details table headers
    await expect(page.getByRole('columnheader', { name: 'Element' })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: 'Winner' })).toBeVisible();

    await page.getByRole('button', { name: 'Score Comparison' }).click();
    await page.waitForTimeout(200);

    // 8. Click "Back to compare" and verify
    await page.getByRole('link', { name: /Back to compare/ }).click();
    await expect(page).toHaveURL('/compare');
  });
});

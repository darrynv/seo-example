import { test, expect } from '@playwright/test';

test.describe('Single Page Audit', () => {
  test('full audit flow against example.com', async ({ page }) => {
    test.setTimeout(60000);

    // 1. Visit home page and verify structure
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Analyze Your SEO Health' })).toBeVisible();
    await expect(page.getByLabel('URL to analyze')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Analyze' })).toBeVisible();

    // 2. Enter URL and submit
    await page.getByLabel('URL to analyze').fill('https://example.com');
    await page.getByRole('button', { name: 'Analyze' }).click();

    // 3. Assert loading state
    await expect(page.getByRole('button', { name: 'Analyzing...' })).toBeVisible();
    await expect(page.getByLabel('URL to analyze')).toBeDisabled();

    // 4. Wait for redirect to /audit/[id]
    await page.waitForURL(/\/audit\/\d+/, { timeout: 30000 });

    // 5. Verify audit page content
    await expect(page).toHaveURL(/\/audit\/\d+/);
    await expect(page.getByText('https://example.com')).toBeVisible();
    await expect(page.getByText('Overall Score')).toBeVisible();

    // Verify 6 category labels are visible
    for (const label of ['Meta Tags', 'Headings', 'Content', 'Images', 'Links', 'Technical']) {
      await expect(page.getByText(label).first()).toBeVisible();
    }

    // 6. Click through all 6 AuditDashboard tabs
    for (const tab of ['Meta Tags', 'Headings', 'Content', 'Technical', 'Recommendations', 'Overview']) {
      await page.getByRole('button', { name: tab }).click();
      await page.waitForTimeout(200);
    }

    // 7. Click "Back to home" link and verify
    await page.getByRole('link', { name: /Back to home/ }).click();
    await expect(page).toHaveURL('/');

    // 8. Verify audit appears in Recent Audits
    await expect(page.getByText('Recent Audits')).toBeVisible();
    await expect(page.getByRole('link', { name: /example\.com/ }).first()).toBeVisible();
  });
});

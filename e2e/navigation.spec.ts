import { test, expect } from '@playwright/test';

test.describe('Navigation & Layout', () => {
  test('header Charlie logo navigates to home', async ({ page }) => {
    await page.goto('/compare');
    await page.getByRole('link', { name: 'Charlie' }).click();
    await expect(page).toHaveURL('/');
  });

  test('header Compare link navigates to /compare', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: 'Compare', exact: true }).click();
    await expect(page).toHaveURL('/compare');
  });

  test('home page compare link navigates to /compare', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: /compare two pages side-by-side/ }).click();
    await expect(page).toHaveURL('/compare');
  });

  test('home page renders heading, form input, and Analyze button', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Analyze Your SEO Health' })).toBeVisible();
    await expect(page.getByLabel('URL to analyze')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Analyze' })).toBeVisible();
  });

  test('compare page renders heading, two inputs, and Compare Pages button', async ({ page }) => {
    await page.goto('/compare');
    await expect(page.getByRole('heading', { name: 'Compare Pages' })).toBeVisible();
    await expect(page.getByLabel('Your URL')).toBeVisible();
    await expect(page.getByLabel('Competitor URL')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Compare Pages' })).toBeVisible();
  });

  test('header shows SEO Analysis Platform', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('SEO Analysis Platform')).toBeVisible();
  });
});

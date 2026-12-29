import { expect, test } from '@playwright/test';

test.describe('DBC Cinema Wrapped 2026 full user journey', () => {
  test('completes onboarding, Ultimate Catalogue Theatre/OTT selection, favourites, wrapped slides, and story export', async ({
    page,
  }) => {
    await page.goto('/');

    // Screen 1: Landing
    await expect(page.getByText(/DEEP BREATHE CINEMA PRESENTS/i)).toBeVisible();
    await expect(page.getByRole('heading', { name: /CINEMA WRAPPED '26/i })).toBeVisible();
    await page.getByRole('button', { name: /Reveal My Cinema Journey/i }).click();

    // Screen 2: Personalization
    await expect(page.getByText(/What's your name\?/i)).toBeVisible();
    await page.getByLabel(/First name or nickname/i).fill('Asha');
    await page.getByRole('button', { name: /Continue as Asha/i }).click();

    // Screen 3: Language Selection -> directly to Ultimate Catalogue /select
    await expect(page.getByText(/Cinema has no language/i)).toBeVisible();
    await page.getByRole('button', { name: /Let's Begin/i }).click();

    // Screen 4: Ultimate Catalogue Movie Selection with Theatre / OTT
    await expect(page.getByText(/Ultimate Catalogue/i)).toBeVisible();
    const posterButtons = page.locator('main button[aria-pressed]');
    await expect(posterButtons.first()).toBeVisible();

    await posterButtons.nth(0).click();
    await posterButtons.nth(1).click();
    await expect(page.getByText(/2 Watched/i)).toBeVisible();

    // Switch second movie to OTT
    await page.locator('div[role="group"] button', { hasText: 'OTT' }).first().click();

    // Proceed to Favourite Selection
    await page.getByRole('button', { name: /Finish/i }).click();
    await expect(page.getByText(/Which was your favourite movie of 2026\?/i)).toBeVisible();
    await page.locator('main button').filter({ hasText: /Tamil/i }).first().click();
    await page.getByRole('button', { name: /Reveal My Wrapped/i }).click();

    // Wrapped Slides including Theatre vs OTT Spend
    await expect(page.getByText(/What a year for cinema/i)).toBeVisible();
    await page.getByRole('button', { name: /Next slide/i }).click();
    await expect(page.getByText(/MOVIES WATCHED/i)).toBeVisible();
    await page.getByRole('button', { name: /Next slide/i }).click();
    await expect(page.getByText(/Theatre vs OTT Breakdown/i)).toBeVisible();

    // Share Studio
    await page.getByRole('button', { name: /Share/i }).first().click();
    await expect(page.getByText(/Export Your Story Card/i)).toBeVisible();
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /Download Story/i }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toContain('dbc-cinema-wrapped-2026');
  });
});

import { test, expect } from '@playwright/test';
import path from 'path';
import { fileURLToPath } from 'node:url';

const testDir = path.dirname(fileURLToPath(import.meta.url));

test.describe('RASD Smoke Test', () => {
  test('end-to-end user workflow: upload, validate, analyze, results, and rtl language switch', async ({
    page,
  }) => {
    // 1. Visit /
    await page.goto('/');
    await expect(page).toHaveTitle(/RASD|رَصْد/i);
    await page.getByRole('button', { name: /التبديل إلى الإنجليزية|English/i }).click();

    // 2. Upload data/sample_upload.csv
    const filePath = path.resolve(testDir, '../../data/sample_upload.csv');
    await page.locator('input[type="file"]').setInputFiles(filePath);

    // 3. Sees validation results on /check
    await page.waitForURL('**/check');
    await expect(
      page.getByRole('heading', { name: 'Required Columns Status' })
    ).toBeVisible();
    await expect(page.getByText(/Contact Availability/i)).toBeVisible();

    // 4. Runs analysis
    const runBtn = page.getByRole('button', { name: /Run Analysis/i });
    await expect(runBtn).toBeEnabled();
    await runBtn.click();

    // 5. Sees results page with at least 1 customer
    await page.waitForURL('**/results/**', { timeout: 30000 });
    await expect(page.getByRole('heading', { name: 'Analysis Results' })).toBeVisible();
    const customerRows = page.locator('tbody tr');
    await expect(customerRows.first()).toBeVisible({ timeout: 15000 });
    const count = await customerRows.count();
    expect(count).toBeGreaterThan(0);

    // 6. Switches to Arabic (RTL) and verifies dir=rtl
    const langBtn = page.getByRole('button', { name: /Switch to Arabic|العربية/i });
    await langBtn.click();
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(page.locator('html')).toHaveAttribute('lang', 'ar');

    // 7. Goes back to English
    const backToEnBtn = page.getByRole('button', { name: /التبديل إلى الإنجليزية|English/i });
    await backToEnBtn.click();
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  });
});


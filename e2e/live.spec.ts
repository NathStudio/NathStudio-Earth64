import { expect, test } from '@playwright/test';
test('site publié : démo Barcelone', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('https://nathstudio.github.io/NathStudio-Earth64/');
  await page.click('#demo');
  await page.waitForSelector('body[data-done="1"]', { timeout: 100_000 });
  const r = await page.evaluate(() => (window as any).__lastResult);
  console.log('LIVE ' + JSON.stringify(r.stats.buildings) + ' ' + r.used.join(','));
  expect(r.stats.buildings).toBeGreaterThan(20);
  expect(errors).toEqual([]);
});

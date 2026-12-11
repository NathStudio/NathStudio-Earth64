import { expect, test } from '@playwright/test';

test('démo Barcelone : génération et capture', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.click('#demo');
  await page.waitForSelector('body[data-done="1"]', { timeout: 100_000 });
  const res = await page.evaluate(() => (window as any).__lastResult);
  console.log(JSON.stringify(res));
  expect(res.stats.buildings).toBeGreaterThan(20);
  expect(res.used).toContain('osm');
  expect(res.used).toContain('icgc-cat');
  await page.waitForTimeout(1000);
  await page.screenshot({ path: 'docs/screenshot-barcelona.png' });
  expect(errors).toEqual([]);
});

test('zone trop grande : message clair', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {}); // page chargée
  await expect(page.locator('#msg')).toContainText('150 à 600 m');
});

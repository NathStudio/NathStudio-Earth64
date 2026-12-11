import { test } from '@playwright/test';
test('perf : 300 m, froid puis avec cache', async ({ page }) => {
  await page.goto('/');
  const out: unknown[] = [];
  for (let i = 0; i < 2; i++) {
    await page.evaluate(() => { delete document.body.dataset.done; });
    await page.click('#demo');
    await page.waitForSelector('body[data-done="1"]', { timeout: 100_000 });
    out.push(await page.evaluate(() => ({ ...(window as any).__lastResult.stats, heapMB: Math.round(((performance as any).memory?.usedJSHeapSize ?? 0) / 1e6) })));
  }
  console.log('PERF ' + JSON.stringify(out));
});

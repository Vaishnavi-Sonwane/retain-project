import { test, expect, ready, customers, countIs, navigate, routes, dataset, slider } from './support';

test('mobile navigation reaches every route, closes its drawer and preserves filters', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await ready(page);
  await expect(page.getByTestId('select-geography')).toBeHidden();
  await page.getByTestId('button-toggle-filters').click();
  await page.getByTestId('select-geography').selectOption('Germany');
  await slider(page, 'slider-salary-min', 100000);
  const n = customers.filter((c) => c.Geography === 'Germany' && c.EstimatedSalary >= 100000).length;
  for (const route of routes) {
    await navigate(page, route, true);
    await countIs(page, n);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      `No page-level horizontal overflow on /${route.path}`).toBe(true);
  }
  await page.getByTestId('button-menu').click();
  await page.getByRole('button', { name: 'Close navigation' }).click();
  await expect(page.getByRole('button', { name: 'Close navigation' })).toBeHidden();
  await page.getByTestId('button-toggle-filters').click();
  await expect(page.getByTestId('select-geography')).toBeHidden();
  await page.setViewportSize({ width: 1440, height: 1000 });
  await expect(page.getByTestId('button-menu')).toBeHidden();
  await expect(page.getByTestId('select-geography')).toBeVisible();
  await expect(page.getByTestId('select-geography')).toHaveValue('Germany');
  await page.getByTestId('button-reset-filters').click();
  await countIs(page, customers.length);
});

test('dark mode changes rendered colors and persists across navigation, reload and mobile', async ({ page }) => {
  await ready(page);
  const html = page.locator('html');
  await expect(html).not.toHaveClass(/dark/);
  const light = await page.locator('body').evaluate((el) => getComputedStyle(el).backgroundColor);
  await page.getByTestId('button-theme').click();
  await expect(html).toHaveClass(/dark/);
  expect(await page.locator('body').evaluate((el) => getComputedStyle(el).backgroundColor)).not.toBe(light);
  for (const route of routes) {
    await navigate(page, route);
    await expect(html).toHaveClass(/dark/);
  }
  await page.reload();
  await countIs(page, customers.length);
  await expect(html).toHaveClass(/dark/);
  expect(await page.evaluate(() => localStorage.getItem('retain-theme'))).toBe('dark');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByTestId('button-theme').click();
  await expect(html).not.toHaveClass(/dark/);
  await page.reload();
  await countIs(page, customers.length);
  await expect(html).not.toHaveClass(/dark/);
  expect(await page.evaluate(() => localStorage.getItem('retain-theme'))).toBe('light');
});

test('both report links open real full-dataset documents independent of shared filters; PDF invokes print', async ({ page, context }) => {
  await context.addInitScript(() => {
    Object.defineProperty(window, 'print', {
      value: () => { document.documentElement.dataset.printCalled = 'true'; },
    });
  });
  await ready(page, 'reports');
  const documents = [
    ['link-research-paper', 'research-paper.html', 'Customer Engagement & Product Utilization Analytics for Retention Strategy'],
    ['link-executive-summary', 'executive-summary.html', 'Executive Summary'],
  ];
  const original: string[] = [];
  for (const filtered of [false, true]) {
    if (filtered) {
      await page.getByTestId('select-geography').selectOption('Germany');
      await countIs(page, customers.filter((c) => c.Geography === 'Germany').length);
    }
    for (const [i, [id, filename, title]] of documents.entries()) {
      const link = page.getByTestId(id);
      await expect(link).toHaveAttribute('href', new RegExp(`/reports/${filename}$`));
      await expect(link).toHaveAttribute('target', '_blank');
      const response = await page.request.get((await link.getAttribute('href'))!);
      expect(response.ok()).toBe(true);
      expect(response.headers()['content-type']).toContain('text/html');
      const popupEvent = page.waitForEvent('popup');
      await link.click();
      const popup = await popupEvent;
      await expect(popup.locator('h1')).toContainText(title);
      const text = await popup.locator('body').innerText();
      expect(text).toMatch(/observational|cross-sectional/i);
      expect(text).not.toContain('Synthetic browser regression fixture');
      if (filtered) expect(text).toBe(original[i]);
      else original[i] = text;
      await popup.getByRole('button', { name: 'Print / Save as PDF' }).click();
      await expect(popup.locator('html')).toHaveAttribute('data-print-called', 'true');
      await popup.close();
    }
  }
  await expect(page.getByText('Static documents generated from the full dataset, independent of on-screen filters.')).toBeVisible();
  await page.getByTestId('button-print').click();
  await expect(page.locator('html')).toHaveAttribute('data-print-called', 'true');
});

test('a truly empty API dataset shows its distinct empty state on all routes', async ({ page }) => {
  await page.unroute('**/api/bank/customers');
  await page.route('**/api/bank/customers', (r) => r.fulfill({ json: dataset([]) }));
  await page.goto('./');
  for (const route of routes) {
    await navigate(page, route);
    await countIs(page, 0, 0);
    await expect(page.getByTestId('status-empty-dataset')).toBeVisible();
    await expect(page.getByTestId('status-empty-filter')).toBeHidden();
    await expect(page.locator('main [data-testid^="button-export-"]')).toHaveCount(0);
  }
});

test('API errors do not display partial figures and Retry restores the dataset', async ({ page }) => {
  await page.unroute('**/api/bank/customers');
  let fail = true;
  await page.route('**/api/bank/customers', (r) => fail ?
    r.fulfill({ status: 503, json: { error: 'Synthetic unavailable snapshot' } }) :
    r.fulfill({ json: dataset() }));
  await page.goto('./');
  await expect(page.getByTestId('status-error')).toBeVisible();
  await expect(page.getByTestId('text-churn-rate')).toBeHidden();
  fail = false;
  await page.getByTestId('button-retry').click();
  await countIs(page, customers.length);
  await expect(page.getByTestId('text-churn-rate')).toBeVisible();
  await expect(page.getByTestId('status-error')).toBeHidden();
});

import { test, expect } from '@playwright/test';
import type { BankDataset } from '@workspace/api-client-react';
import { countIs, csv, sum } from './support';

// Intentionally no mocked fixture: catches frontend/API wiring regressions.
// Counts are read dynamically and no real names/identifiers are saved as evidence.
test.use({ trace: 'off', screenshot: 'off' });
test('real snapshot visible counts match downloaded geography and product cohorts', async ({ page, request }) => {
  const response = await request.get('/api/bank/customers');
  expect(response.ok(), 'Start the managed API Server workflow before running the live smoke test').toBe(true);
  const data = await response.json() as BankDataset;
  expect(data.customers.length).toBeGreaterThan(0);
  await page.goto('./');
  await countIs(page, data.customers.length, data.customers.length);
  expect(sum(await csv(page, 'churn-by-geography.csv'), 'n')).toBe(data.customers.length);
  const geography = data.customers[0].Geography;
  await page.getByTestId('select-geography').selectOption(geography);
  const filtered = data.customers.filter((c) => c.Geography === geography);
  await countIs(page, filtered.length, data.customers.length);
  const exported = await csv(page, 'churn-by-product-count.csv');
  expect(sum(exported, 'n')).toBe(filtered.length);
  expect(sum(exported, 'exited')).toBe(filtered.filter((c) => c.Exited === 1).length);
});

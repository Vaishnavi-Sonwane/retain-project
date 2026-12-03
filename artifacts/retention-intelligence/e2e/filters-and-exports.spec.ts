import type { BankCustomer } from '@workspace/api-client-react';
import type { Page } from '@playwright/test';
import { test, expect, ready, customers, countIs, navigate, routes, slider, csv, sum, candidates } from './support';

type FilterCase = {
  name: string;
  apply: (page: Page) => Promise<void>;
  match: (c: BankCustomer) => boolean;
};
const cases: FilterCase[] = [
  { name: 'geography', apply: async (p) => { await p.getByTestId('select-geography').selectOption('Germany'); }, match: (c) => c.Geography === 'Germany' },
  { name: 'active', apply: async (p) => { await p.getByTestId('button-activity-active').click(); }, match: (c) => c.IsActiveMember === 1 },
  { name: 'inactive', apply: async (p) => { await p.getByTestId('button-activity-inactive').click(); }, match: (c) => c.IsActiveMember === 0 },
  { name: 'product lower bound', apply: (p) => slider(p, 'slider-products', 2), match: (c) => c.NumOfProducts >= 2 },
  { name: 'product upper bound', apply: (p) => slider(p, 'slider-products', 3, 1), match: (c) => c.NumOfProducts <= 3 },
  { name: 'balance inclusive boundary', apply: (p) => slider(p, 'slider-balance-min', 100000), match: (c) => c.Balance >= 100000 },
  { name: 'salary inclusive boundary', apply: (p) => slider(p, 'slider-salary-min', 100000), match: (c) => c.EstimatedSalary >= 100000 },
];

for (const filter of cases) {
  test(`${filter.name}: visible cohort and exported rows agree`, async ({ page }) => {
    await ready(page);
    await filter.apply(page);
    const expected = customers.filter(filter.match);
    expect(expected.length).toBeGreaterThan(0);
    expect(expected.length).toBeLessThan(customers.length);
    await countIs(page, expected.length);
    const data = await csv(page, 'churn-by-geography.csv');
    expect(sum(data, 'n')).toBe(expected.length);
    for (const row of data) {
      const cohort = expected.filter((c) => c.Geography === row.geography);
      expect(Number(row.n)).toBe(cohort.length);
      expect(Number(row.exited)).toBe(cohort.filter((c) => c.Exited === 1).length);
    }
    await page.getByTestId('button-reset-filters').click();
    await countIs(page, customers.length);
    await expect(page.getByTestId('button-reset-filters')).toBeDisabled();
    await expect(page.getByTestId('select-geography')).toHaveValue('all');
    for (const [id, values] of [
      ['slider-products', ['1', '4']], ['slider-balance-min', ['0']], ['slider-salary-min', ['0']],
    ] as const) {
      for (let i = 0; i < values.length; i++)
        await expect(page.getByTestId(id).getByRole('slider').nth(i)).toHaveAttribute('aria-valuenow', values[i]);
    }
  });
}

// Check actual downloaded data, not only download events or filename extensions.
// Exports with overlapping profiles are compared row-by-row, never summed.
async function verifyExports(page: Page, path: string, rows: BankCustomer[]) {
  const n = rows.length;
  const exited = rows.filter((r) => r.Exited === 1).length;
  async function partition(name: string, ...fields: string[]) {
    const data = await csv(page, name);
    expect(sum(data, ...fields), name).toBe(n);
    expect(JSON.stringify(data)).not.toMatch(/NaN|Infinity|undefined/);
    return data;
  }
  async function rates(name: string) {
    const data = await partition(name, 'n');
    expect(sum(data, 'exited'), name).toBe(exited);
    data.forEach((r) => {
      expect(Number(r.exited)).toBeLessThanOrEqual(Number(r.n));
      if (Number(r.n)) expect(Number(r.churn_rate_pct)).toBeCloseTo(100 * Number(r.exited) / Number(r.n), 2);
    });
    return data;
  }
  if (path === '') {
    await expect(page.getByTestId('kpi-retention').locator('..')).toContainText(`n = ${n}`);
    for (const name of ['churn-by-engagement', 'churn-by-geography', 'churn-by-product-count', 'churn-by-balance-band', 'churn-by-year'])
      await rates(`${name}.csv`);
  } else if (path === 'engagement') {
    const profile = await csv(page, 'churn-by-profile.csv');
    const definitions: Record<string, (c: BankCustomer) => boolean> = {
      'Active members': (c) => c.IsActiveMember === 1,
      'Inactive members': (c) => c.IsActiveMember === 0,
      Sticky: (c) => c.IsActiveMember === 1 && c.NumOfProducts === 2,
      'Premium inactive': (c) => c.Balance >= 100000 && c.IsActiveMember === 0,
      'Zero-balance inactive': (c) => c.Balance === 0 && c.IsActiveMember === 0,
      'Single-product inactive': (c) => c.NumOfProducts === 1 && c.IsActiveMember === 0,
      'Deep holders': (c) => c.NumOfProducts >= 3,
    };
    expect(profile).toHaveLength(7);
    for (const r of profile) {
      const group = rows.filter(definitions[r.profile]);
      expect(Number(r.n)).toBe(group.length);
      expect(Number(r.exited)).toBe(group.filter((c) => c.Exited === 1).length);
      const cells = page.getByTestId(`row-profile-${r.profile.toLowerCase().replace(/\s+/g, '-')}`).locator('td');
      await expect(cells.nth(2)).toHaveText(r.n);
      await expect(cells.nth(4)).toHaveText(r.exited);
      await expect(cells.nth(5)).toContainText(group.length ? `${(100 * Number(r.exited) / group.length).toFixed(1)}%` : 'N/A');
    }
    await partition('balance-by-activity.csv', 'active_n', 'inactive_n');
    await partition('age-by-activity.csv', 'active_n', 'inactive_n');
  } else if (path === 'products') {
    const products = await rates('churn-by-products.csv');
    for (const r of products)
      expect(Number(r.n)).toBe(rows.filter((c) => c.NumOfProducts === Number(r.products)).length);
    const counts = await partition('customers-by-products.csv', 'retained', 'exited');
    expect(sum(counts, 'exited')).toBe(exited);
    await rates('churn-by-card.csv');
    await partition('card-mix-by-products.csv', 'card', 'nocard');
    await partition('churn-products-card.csv', 'card_n', 'nocard_n');
    await expect(page.getByTestId('kpi-card-ownership').locator('..')).toContainText(`of ${n}`);
  } else if (path === 'at-risk') {
    const premium = rows.filter((r) => r.Balance >= 100000 && r.IsActiveMember === 0);
    const retained = candidates(rows);
    await expect(page.getByTestId('kpi-candidates-n')).toHaveText(String(retained.length));
    await expect(page.getByTestId('kpi-historic-n')).toHaveText(String(premium.length - retained.length));
    const data = await csv(page, 'premium-inactive-by-geography.csv');
    expect(sum(data, 'exited', 'retained')).toBe(premium.length);
    expect(sum(data, 'retained')).toBe(retained.length);
    if (retained.length) {
      const exported = await csv(page, 'retained-premium-inactive-candidates.csv');
      expect(exported).toHaveLength(retained.length);
      expect(exported.map((r) => Number(r.CustomerId)).sort()).toEqual(retained.map((r) => r.CustomerId).sort());
    } else await expect(page.getByTestId('button-export-candidates')).toBeDisabled();
  } else if (path === 'relationship') {
    await rates('churn-by-tier.csv');
    await partition('score-distribution.csv', 'customers');
    const table = page.locator('main table tbody tr');
    let visibleTotal = 0;
    for (let i = 0; i < 4; i++) visibleTotal += Number(await table.nth(i).locator('td').nth(1).innerText());
    expect(visibleTotal).toBe(n);
  } else {
    await expect(page.getByTestId('text-finding-0')).toContainText(`across ${n} customers`);
    await expect(page.getByTestId('text-finding-3')).toContainText(`${candidates(rows).length} of them are still retained`);
    if (n !== customers.length)
      await expect(page.getByText(`Filters are active: figures describe the filtered population of ${n}.`)).toBeVisible();
  }
}

for (const combined of [false, true]) {
  test(`${combined ? 'combined filters' : 'unfiltered'} persist through all six routes and every chart export`, async ({ page }) => {
    await ready(page);
    let expected = customers;
    if (combined) {
      await page.getByTestId('select-geography').selectOption('France');
      await page.getByTestId('button-activity-inactive').click();
      await slider(page, 'slider-products', 2);
      await slider(page, 'slider-products', 3, 1);
      await slider(page, 'slider-balance-min', 100000);
      await slider(page, 'slider-salary-min', 100000);
      expected = customers.filter((c) => c.Geography === 'France' && c.IsActiveMember === 0 &&
        c.NumOfProducts >= 2 && c.NumOfProducts <= 3 && c.Balance >= 100000 && c.EstimatedSalary >= 100000);
      expect(expected.length).toBeGreaterThan(0);
    }
    for (const route of routes) {
      await navigate(page, route);
      await countIs(page, expected.length);
      await verifyExports(page, route.path, expected);
    }
  });
}

test('no-match filters show a safe empty state on every route and reset restores exports', async ({ page }) => {
  await ready(page);
  // The active max-balance customer belongs to France, giving an empty intersection.
  await page.getByTestId('select-geography').selectOption('Spain');
  await page.getByTestId('button-activity-active').click();
  await slider(page, 'slider-balance-min', 200000);
  for (const route of routes) {
    await navigate(page, route);
    await countIs(page, 0);
    await expect(page.getByTestId('status-empty-filter')).toBeVisible();
    await expect(page.locator('main table, main svg.recharts-surface')).toHaveCount(0);
    await expect(page.locator('main button[data-testid^="button-export-"]')).toHaveCount(0);
  }
  await page.getByTestId('button-reset-empty').click();
  await countIs(page, customers.length);
  await expect(page.getByTestId('text-finding-0')).toBeVisible();
  await navigate(page, routes[0]);
  expect(sum(await csv(page, 'churn-by-geography.csv'), 'n')).toBe(customers.length);
});

for (const route of routes) {
  test(`direct route loads: /${route.path}`, async ({ page }) => {
    await ready(page, route.path);
    await expect(page.getByTestId('text-page-title')).toHaveText(route.title);
    await expect(page.getByTestId('status-error')).toBeHidden();
  });
}

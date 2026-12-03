import { test as base, expect, type Page } from '@playwright/test';
import type { BankCustomer, BankDataset } from '@workspace/api-client-react';

// Deliberately synthetic: never export customer data into test evidence.
// Crossed dimensions, exact cutoffs, >2 candidate pages, two years and CSV quoting.
export const customers: BankCustomer[] = Array.from({ length: 48 }, (_, i) => ({
  Year: 2024 + (i % 2),
  CustomerId: 900000 + i,
  Surname: i === 0 ? 'Comma, "Quote"\nNewline' : `Family${String(i).padStart(2, '0')}`,
  CreditScore: 500 + i * 7,
  Geography: ['France', 'Germany', 'Spain'][i % 3],
  Gender: i % 2 ? 'Female' : 'Male',
  Age: 20 + i,
  Tenure: i % 11,
  Balance: [100000, 105000, 150000, 200000, 0, 5000, 50000, 99999][i % 8],
  NumOfProducts: 1 + (Math.floor(i / 3) % 4),
  HasCrCard: i % 2,
  IsActiveMember: i % 7 === 6 ? 1 : 0,
  EstimatedSalary: [100000, 5000, 150000, 200000, 99999, 105000][i % 6],
  Exited: i % 5 === 4 ? 1 : 0,
}));
// Add retained premium inactive rows to ensure pagination is meaningful.
customers.push(...Array.from({ length: 24 }, (_, i) => ({
  ...customers[i], CustomerId: 910000 + i, Surname: `Extra${String(i).padStart(2, '0')}`,
  Balance: 110000 + i * 1000, IsActiveMember: 0, Exited: 0,
})));

export function dataset(rows = customers): BankDataset {
  return {
    customers: rows, source: 'Synthetic browser regression fixture',
    validation: {
      totalRows: rows.length, validRows: rows.length, rejectedRows: 0,
      duplicateIds: 0, missingValues: 0, binaryConsistent: true, notes: [],
    },
  };
}

export const routes = [
  { path: '', nav: 'overview', title: 'Engagement and churn, as observed' },
  { path: 'engagement', nav: 'engagement', title: 'Engagement profiles' },
  { path: 'products', nav: 'products', title: 'Product depth and card mix' },
  { path: 'at-risk', nav: 'at-risk-detector', title: 'High-value, disengaged, still here' },
  { path: 'relationship', nav: 'relationship-score', title: 'Rule-based relationship score' },
  { path: 'reports', nav: 'reports', title: 'Findings and method' },
] as const;

export const test = base.extend<{ snapshot: void }>({
  snapshot: [async ({ page }, use) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.route('**/api/bank/customers', (route) => route.fulfill({ json: dataset() }));
    await use();
    expect(errors, 'Uncaught browser errors').toEqual([]);
  }, { auto: true }],
});
export { expect };

export async function ready(page: Page, path = '') {
  await page.goto(`./${path}`);
  await expect(page.getByTestId('text-filtered-n')).toHaveText(`n = ${customers.length} / ${customers.length}`);
}

export async function countIs(page: Page, n: number, total = customers.length) {
  await expect(page.getByTestId('text-filtered-n')).toHaveText(
    `n = ${n.toLocaleString('en-US')} / ${total.toLocaleString('en-US')}`,
  );
}

export async function navigate(page: Page, route: typeof routes[number], mobile = false) {
  if (mobile) await page.getByTestId('button-menu').click();
  await page.getByTestId(`link-nav-${route.nav}`).filter({ visible: true }).click();
  await expect(page.getByTestId('text-page-title')).toHaveText(route.title);
  if (mobile) await expect(page.getByRole('button', { name: 'Close navigation' })).toBeHidden();
}

// Keyboard interaction tests the actual Radix slider, not a React state shortcut.
export async function slider(page: Page, id: string, value: number, thumb = 0) {
  const control = page.getByTestId(id).getByRole('slider').nth(thumb);
  const current = Number(await control.getAttribute('aria-valuenow'));
  const step = id === 'slider-products' ? 1 : 5000;
  await control.focus();
  for (let i = 0; i < Math.abs(value - current) / step; i++) {
    await control.press(value > current ? 'ArrowRight' : 'ArrowLeft');
  }
  await expect(control).toHaveAttribute('aria-valuenow', String(value));
}

// RFC4180-style reader: preserves embedded commas, doubled quotes and newlines.
export function parseCsv(text: string): Record<string, string>[] {
  const records: string[][] = [];
  let row: string[] = [], field = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      if (quoted && text[i + 1] === '"') { field += '"'; i++; }
      else quoted = !quoted;
    } else if (!quoted && (c === ',' || c === '\n')) {
      row.push(field); field = '';
      if (c === '\n') { records.push(row); row = []; }
    } else field += c;
  }
  row.push(field); records.push(row);
  const [header, ...body] = records;
  expect(new Set(header).size).toBe(header.length);
  return body.map((r) => {
    expect(r.length, 'CSV field count').toBe(header.length);
    return Object.fromEntries(header.map((h, i) => [h, r[i]]));
  });
}

export async function csv(page: Page, name: string) {
  const id = name === 'retained-premium-inactive-candidates.csv' ?
    'button-export-candidates' : `button-export-${name.replace('.csv', '')}`;
  const [file] = await Promise.all([
    page.waitForEvent('download', { timeout: 10000 }),
    page.getByTestId(id).click({ timeout: 10000 }),
  ]);
  expect(file.suggestedFilename()).toBe(name);
  expect(await file.failure()).toBeNull();
  const stream = await file.createReadStream();
  if (!stream) throw new Error(`Download ${name} had no body`);
  const chunks: Buffer[] = [];
  for await (const chunk of stream) chunks.push(Buffer.from(chunk));
  return parseCsv(Buffer.concat(chunks).toString('utf8'));
}

export function sum(rows: Record<string, string>[], ...fields: string[]) {
  return rows.reduce((n, r) => n + fields.reduce((s, f) => s + Number(r[f]), 0), 0);
}

export function candidates(rows = customers, premium = 100000) {
  return rows.filter((c) => c.Balance >= premium && c.IsActiveMember === 0 && c.Exited === 0);
}

export async function candidateExport(page: Page, expected: BankCustomer[]) {
  const rows = await csv(page, 'retained-premium-inactive-candidates.csv');
  expect(rows.map((r) => Number(r.CustomerId))).toEqual(expected.map((c) => c.CustomerId));
  rows.forEach((r, i) => {
    const c = expected[i];
    expect(r).toMatchObject({
      Surname: c.Surname, Geography: c.Geography, Gender: c.Gender,
      Age: String(c.Age), Tenure: String(c.Tenure), CreditScore: String(c.CreditScore),
      Balance_EUR: String(c.Balance), EstimatedSalary_EUR: String(c.EstimatedSalary),
      NumOfProducts: String(c.NumOfProducts), HasCrCard: String(c.HasCrCard), IsActiveMember: '0',
    });
    expect(Object.keys(r)).toEqual([
      'CustomerId', 'Surname', 'Geography', 'Gender', 'Age', 'Tenure', 'CreditScore',
      'Balance_EUR', 'EstimatedSalary_EUR', 'NumOfProducts', 'HasCrCard', 'IsActiveMember',
      'relationship_score', 'tier', 'salary_balance_mismatch_heuristic',
    ]);
    expect(Number.isFinite(Number(r.relationship_score))).toBe(true);
    expect(['Weak', 'Developing', 'Strong']).toContain(r.tier);
  });
  return rows;
}

import { test, expect, ready, customers, candidates, candidateExport, csv, countIs, navigate, routes } from './support';

test('risk pagination and all numeric/text sorts keep full CSV order and contents', async ({ page }) => {
  await ready(page, 'at-risk');
  const expected = candidates().sort((a, b) => b.Balance - a.Balance);
  expect(expected.length).toBeGreaterThan(30);
  const tableRows = page.locator('[data-testid^="row-candidate-"]');
  const ids = async () => (await tableRows.evaluateAll((rows) => rows.map((r) => r.getAttribute('data-testid'))))
    .map((id) => Number(id!.replace('row-candidate-', '')));
  await expect(tableRows).toHaveCount(15);
  expect(await ids()).toEqual(expected.slice(0, 15).map((c) => c.CustomerId));
  await expect(page.getByTestId('button-prev-page')).toBeDisabled();
  await candidateExport(page, expected);
  await page.getByTestId('button-next-page').click();
  expect(await ids()).toEqual(expected.slice(15, 30).map((c) => c.CustomerId));
  // Export covers the entire list, not just the current page.
  await candidateExport(page, expected);
  await page.getByTestId('button-next-page').click();
  expect(await ids()).toEqual(expected.slice(30, 45).map((c) => c.CustomerId));
  await expect(page.getByTestId('button-next-page')).toBeDisabled();
  await page.getByTestId('button-prev-page').click();
  expect(await ids()).toEqual(expected.slice(15, 30).map((c) => c.CustomerId));

  for (const [key, exportedKey] of [
    ['CustomerId', 'CustomerId'], ['Surname', 'Surname'], ['Geography', 'Geography'],
    ['Age', 'Age'], ['Tenure', 'Tenure'], ['Balance', 'Balance_EUR'],
    ['EstimatedSalary', 'EstimatedSalary_EUR'], ['NumOfProducts', 'NumOfProducts'],
    ['CreditScore', 'CreditScore'], ['score', 'relationship_score'],
  ]) {
    for (const dir of [-1, 1]) {
      await page.getByTestId(`button-sort-${key}`).click();
      await expect(page.getByTestId('button-prev-page')).toBeDisabled();
      const data = await csv(page, 'retained-premium-inactive-candidates.csv');
      expect(data).toHaveLength(expected.length);
      expect(await ids()).toEqual(data.slice(0, 15).map((r) => Number(r.CustomerId)));
      const text = key === 'Surname' || key === 'Geography';
      for (let i = 1; i < data.length; i++) {
        const cmp = text ? data[i - 1][exportedKey].localeCompare(data[i][exportedKey]) :
          Number(data[i - 1][exportedKey]) - Number(data[i][exportedKey]);
        expect(cmp * dir, `${key} sort direction ${dir}`).toBeLessThanOrEqual(0);
      }
    }
  }
});

test('risk search handles surname, ID, country, whitespace and no results without changing cohort totals', async ({ page }) => {
  await ready(page, 'at-risk');
  const sorted = candidates().sort((a, b) => b.Balance - a.Balance);
  for (const term of ['fAmIlY', String(sorted[0].CustomerId), '  gErMaNy  ', 'Comma, "Quote"\nNewline']) {
    // search inputs normalize embedded newlines; use its unique comma/quote prefix.
    const query = term.includes('\n') ? 'Comma, "Quote"' : term;
    await page.getByTestId('input-search').fill(query);
    const s = query.trim().toLowerCase();
    const expected = sorted.filter((c) => c.Surname.toLowerCase().includes(s) ||
      String(c.CustomerId).includes(s) || c.Geography.toLowerCase().includes(s));
    expect(expected.length).toBeGreaterThan(0);
    await candidateExport(page, expected);
    await countIs(page, customers.length);
    await expect(page.getByTestId('kpi-candidates-n')).toHaveText(String(sorted.length));
  }
  await page.getByTestId('input-search').fill('not-a-real-customer');
  await expect(page.getByTestId('status-no-candidates')).toBeVisible();
  await expect(page.getByTestId('button-export-candidates')).toBeDisabled();
  await expect(page.getByTestId('button-next-page')).toBeDisabled();
  await expect(page.getByTestId('button-prev-page')).toBeDisabled();
  await page.getByTestId('input-search').clear();
  await expect(page.getByTestId('status-no-candidates')).toBeHidden();
  await candidateExport(page, sorted);
});

test('thresholds and mismatch checkbox affect the displayed list, export and shared premium KPIs', async ({ page }) => {
  await ready(page, 'at-risk');
  await page.getByTestId('input-premium-threshold').fill('0');
  await page.getByTestId('input-salary-threshold').fill('100000');
  const all = candidates(customers, 0);
  const mismatch = all.filter((c) => c.EstimatedSalary >= 100000 && c.Balance < c.EstimatedSalary * 0.1);
  expect(mismatch.length).toBeGreaterThan(0);
  await expect(page.getByTestId('kpi-mismatch')).toHaveText(String(mismatch.length));
  await page.getByTestId('checkbox-mismatch').check();
  const exported = await candidateExport(page, mismatch.sort((a, b) => b.Balance - a.Balance));
  expect(exported.every((r) => r.salary_balance_mismatch_heuristic === 'flag')).toBe(true);
  await page.getByTestId('input-salary-threshold').fill('200000');
  const changed = mismatch.filter((c) => c.EstimatedSalary >= 200000);
  await expect(page.getByTestId('kpi-mismatch')).toHaveText(String(changed.length));
  if (changed.length) await candidateExport(page, changed.sort((a, b) => b.Balance - a.Balance));
  else await expect(page.getByTestId('status-no-candidates')).toBeVisible();
  await page.getByTestId('checkbox-mismatch').uncheck();
  await page.getByTestId('input-premium-threshold').fill('150000');
  const premium = customers.filter((c) => c.IsActiveMember === 0 && c.Balance >= 150000);
  await expect(page.getByTestId('kpi-candidates-n')).toHaveText(String(candidates(customers, 150000).length));
  await navigate(page, routes[0]);
  await expect(page.getByTestId('kpi-premium-inactive')).toHaveText(String(premium.length));
  await navigate(page, routes[3]);
  await expect(page.getByTestId('input-premium-threshold')).toHaveValue('150000');
  await page.getByTestId('button-reset-thresholds').click();
  await expect(page.getByTestId('input-premium-threshold')).toHaveValue('100000');
  await expect(page.getByTestId('input-salary-threshold')).toHaveValue('100000');
  await page.getByTestId('input-premium-threshold').fill('999999');
  await expect(page.getByTestId('status-no-candidates')).toBeVisible();
  await expect(page.getByTestId('button-export-candidates')).toBeDisabled();
});

test('shrinking the shared cohort on the last page clamps pagination and keeps exports complete', async ({ page }) => {
  await ready(page, 'at-risk');
  await page.getByTestId('button-next-page').click();
  await page.getByTestId('button-next-page').click();
  await page.getByTestId('select-geography').selectOption('Germany');
  const expected = candidates().filter((c) => c.Geography === 'Germany').sort((a, b) => b.Balance - a.Balance);
  expect(expected.length).toBeLessThanOrEqual(15);
  await expect(page.locator('[data-testid^="row-candidate-"]')).toHaveCount(expected.length);
  await expect(page.getByTestId('button-prev-page')).toBeDisabled();
  await expect(page.getByTestId('button-next-page')).toBeDisabled();
  await candidateExport(page, expected);
});

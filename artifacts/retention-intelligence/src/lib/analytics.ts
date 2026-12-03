import type { BankCustomer } from '@workspace/api-client-react';

export type Customer = BankCustomer;

export interface Cohort {
  n: number;
  exited: number;
  churn: number | null;
}

export function cohort(rows: Customer[]): Cohort {
  const n = rows.length;
  let exited = 0;
  for (const r of rows) if (r.Exited === 1) exited++;
  return { n, exited, churn: n ? exited / n : null };
}

export const mean = (xs: number[]): number | null => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
export const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

export function relationshipScore(c: Customer): number {
  return (
    50 * (c.IsActiveMember === 1 ? 1 : 0) +
    25 * (c.NumOfProducts === 2 ? 1 : 0) +
    15 * (c.HasCrCard === 1 ? 1 : 0) +
    10 * Math.min(c.Tenure / 10, 1)
  );
}

export type Tier = 'Weak' | 'Developing' | 'Strong';
export const TIERS: Tier[] = ['Weak', 'Developing', 'Strong'];
export function tierOf(score: number): Tier {
  if (score >= 70) return 'Strong';
  if (score >= 40) return 'Developing';
  return 'Weak';
}

export const isSticky = (c: Customer) => c.IsActiveMember === 1 && c.NumOfProducts === 2;
export const isSalaryMismatch = (c: Customer, salaryHigh: number) =>
  c.EstimatedSalary >= salaryHigh && c.Balance < 0.1 * c.EstimatedSalary;

export interface Kpis {
  n: number;
  churn: number | null;
  retention: number | null;
  activeShare: number | null;
  premiumInactiveCount: number;
  premiumInactiveBalance: number;
  engagementRetentionRatio: number | null;
  productDepthIndex: number | null;
  highBalanceDisengagement: number | null;
  cardStickinessPp: number | null;
  relationshipStrengthIndex: number | null;
  active: Cohort;
  inactive: Cohort;
}

export function computeKpis(rows: Customer[], premium: number): Kpis {
  const all = cohort(rows);
  const activeRows = rows.filter((r) => r.IsActiveMember === 1);
  const inactiveRows = rows.filter((r) => r.IsActiveMember !== 1);
  const active = cohort(activeRows);
  const inactive = cohort(inactiveRows);
  const premiumRows = rows.filter((r) => r.Balance >= premium);
  const premiumInactive = premiumRows.filter((r) => r.IsActiveMember !== 1);
  const retained = rows.filter((r) => r.Exited !== 1);
  const card = cohort(rows.filter((r) => r.HasCrCard === 1));
  const noCard = cohort(rows.filter((r) => r.HasCrCard !== 1));
  const cardRet = card.churn === null ? null : 1 - card.churn;
  const noCardRet = noCard.churn === null ? null : 1 - noCard.churn;
  return {
    n: all.n,
    churn: all.churn,
    retention: all.churn === null ? null : 1 - all.churn,
    activeShare: all.n ? activeRows.length / all.n : null,
    premiumInactiveCount: premiumInactive.length,
    premiumInactiveBalance: sum(premiumInactive.map((r) => r.Balance)),
    engagementRetentionRatio:
      inactive.churn !== null && active.churn !== null && active.churn > 0 ? inactive.churn / active.churn : null,
    productDepthIndex: mean(retained.map((r) => r.NumOfProducts)),
    highBalanceDisengagement: premiumRows.length ? premiumInactive.length / premiumRows.length : null,
    cardStickinessPp: cardRet !== null && noCardRet !== null ? (cardRet - noCardRet) * 100 : null,
    relationshipStrengthIndex: mean(rows.map(relationshipScore)),
    active,
    inactive,
  };
}

export function groupBy<K extends string | number>(rows: Customer[], key: (c: Customer) => K): Map<K, Customer[]> {
  const m = new Map<K, Customer[]>();
  for (const r of rows) {
    const k = key(r);
    const arr = m.get(k);
    if (arr) arr.push(r);
    else m.set(k, [r]);
  }
  return m;
}

export const BALANCE_BANDS: { label: string; test: (b: number) => boolean }[] = [
  { label: 'Zero', test: (b) => b === 0 },
  { label: '0–50k', test: (b) => b > 0 && b < 50000 },
  { label: '50–100k', test: (b) => b >= 50000 && b < 100000 },
  { label: '100–150k', test: (b) => b >= 100000 && b < 150000 },
  { label: '150k+', test: (b) => b >= 150000 },
];

export const AGE_BANDS: { label: string; test: (a: number) => boolean }[] = [
  { label: '18–29', test: (a) => a < 30 },
  { label: '30–39', test: (a) => a >= 30 && a < 40 },
  { label: '40–49', test: (a) => a >= 40 && a < 50 },
  { label: '50–59', test: (a) => a >= 50 && a < 60 },
  { label: '60+', test: (a) => a >= 60 },
];

/* ---------- formatting ---------- */
const eurFmt = new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const eurCompact = new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR', notation: 'compact', maximumFractionDigits: 1 });
export const eur = (v: number) => eurFmt.format(v);
export const eurC = (v: number) => eurCompact.format(v);
export const int = (v: number) => v.toLocaleString('en-US');
export const pct = (v: number | null, d = 1) => (v === null || !isFinite(v) ? 'N/A' : `${(v * 100).toFixed(d)}%`);
export const fix = (v: number | null, d = 2) => (v === null || !isFinite(v) ? 'N/A' : v.toFixed(d));
export const pp = (v: number | null) => (v === null || !isFinite(v) ? 'N/A' : `${v > 0 ? '+' : ''}${v.toFixed(1)} pp`);
export const ratePct = (v: number | null) => (v === null ? 0 : +(v * 100).toFixed(2));

/* ---------- csv ---------- */
export function downloadCsv(filename: string, rows: Record<string, unknown>[]) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const esc = (v: unknown) => {
    const s = v === null || v === undefined ? '' : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = [headers.join(','), ...rows.map((r) => headers.map((h) => esc(r[h])).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

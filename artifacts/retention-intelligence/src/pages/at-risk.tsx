import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Download, Search } from 'lucide-react';
import { useAnalysis } from '@/context/analysis';
import { ChartCard, DataGate, Kpi, KpiGrid, Note, PageHeader, usePalette } from '@/components/kit';
import { GroupedBars } from '@/components/charts';
import { cohort, downloadCsv, eur, eurC, fix, int, isSalaryMismatch, mean, pct, relationshipScore, sum, tierOf, type Customer } from '@/lib/analytics';
import { cn } from '@/lib/utils';

type SortKey = 'CustomerId' | 'Surname' | 'Geography' | 'Balance' | 'EstimatedSalary' | 'NumOfProducts' | 'Tenure' | 'Age' | 'CreditScore' | 'score';
const PAGE = 15;

function Threshold({ label, value, onChange, id }: { label: string; value: number; onChange: (n: number) => void; id: string }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="eyebrow">{label}</span>
      <div className="flex items-center rounded border border-input bg-background focus-within:border-primary">
        <span className="pl-2 text-xs text-muted-foreground">€</span>
        <input type="number" min={0} step={5000} value={value} onChange={(e) => onChange(Math.max(0, Number(e.target.value) || 0))}
          className="num h-8 w-32 bg-transparent px-2 text-sm outline-none" data-testid={id} />
      </div>
    </label>
  );
}

function Body() {
  const { rows, premium, setPremium, salaryHigh, setSalaryHigh } = useAnalysis();
  const p = usePalette();
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'Balance', dir: -1 });
  const [page, setPage] = useState(0);
  const [mismatchOnly, setMismatchOnly] = useState(false);

  const premiumInactive = useMemo(() => rows.filter((r) => r.Balance >= premium && r.IsActiveMember !== 1), [rows, premium]);
  const historic = useMemo(() => premiumInactive.filter((r) => r.Exited === 1), [premiumInactive]);
  const candidates = useMemo(() => premiumInactive.filter((r) => r.Exited !== 1), [premiumInactive]);
  const group = cohort(premiumInactive);
  const mismatchN = candidates.filter((c) => isSalaryMismatch(c, salaryHigh)).length;

  const compare = useMemo(() => {
    const metric = (rs: Customer[]) => ({
      age: mean(rs.map((r) => r.Age)), tenure: mean(rs.map((r) => r.Tenure)), products: mean(rs.map((r) => r.NumOfProducts)),
      card: rs.length ? rs.filter((r) => r.HasCrCard === 1).length / rs.length : null, credit: mean(rs.map((r) => r.CreditScore)), balance: mean(rs.map((r) => r.Balance)),
    });
    return { h: metric(historic), c: metric(candidates) };
  }, [historic, candidates]);

  const geoCmp = useMemo(() => {
    const geos = Array.from(new Set(premiumInactive.map((r) => r.Geography))).sort();
    return geos.map((g) => ({ name: g, exited: historic.filter((r) => r.Geography === g).length, retained: candidates.filter((r) => r.Geography === g).length }));
  }, [premiumInactive, historic, candidates]);

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    let out = candidates.map((c) => ({ ...c, score: relationshipScore(c), mismatch: isSalaryMismatch(c, salaryHigh) }));
    if (s) out = out.filter((c) => c.Surname.toLowerCase().includes(s) || String(c.CustomerId).includes(s) || c.Geography.toLowerCase().includes(s));
    if (mismatchOnly) out = out.filter((c) => c.mismatch);
    out.sort((a, b) => {
      const av = a[sort.key];
      const bv = b[sort.key];
      return (typeof av === 'string' ? av.localeCompare(bv as string) : (av as number) - (bv as number)) * sort.dir;
    });
    return out;
  }, [candidates, q, sort, salaryHigh, mismatchOnly]);

  const pages = Math.max(1, Math.ceil(list.length / PAGE));
  const cur = Math.min(page, pages - 1);
  const slice = list.slice(cur * PAGE, cur * PAGE + PAGE);

  const exportList = () =>
    downloadCsv('retained-premium-inactive-candidates.csv', list.map((c) => ({
      CustomerId: c.CustomerId, Surname: c.Surname, Geography: c.Geography, Gender: c.Gender, Age: c.Age, Tenure: c.Tenure, CreditScore: c.CreditScore,
      Balance_EUR: c.Balance, EstimatedSalary_EUR: c.EstimatedSalary, NumOfProducts: c.NumOfProducts, HasCrCard: c.HasCrCard, IsActiveMember: c.IsActiveMember,
      relationship_score: c.score, tier: tierOf(c.score), salary_balance_mismatch_heuristic: c.mismatch ? 'flag' : '',
    })));

  const th = (key: SortKey, label: string, right = false) => (
    <th className={cn('px-3 py-2.5 font-normal', right && 'text-right')}>
      <button onClick={() => { setSort((s) => ({ key, dir: s.key === key ? (s.dir === 1 ? -1 : 1) : -1 })); setPage(0); }}
        className={cn('eyebrow inline-flex items-center gap-1 transition-colors hover:!text-foreground', sort.key === key && '!text-primary')} data-testid={`button-sort-${key}`}>
        {label}{sort.key === key && (sort.dir === 1 ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />)}
      </button>
    </th>
  );

  const rowsCmp: [string, (x: typeof compare.h) => string][] = [
    ['Mean age (years)', (x) => fix(x.age, 1)], ['Mean tenure (years)', (x) => fix(x.tenure, 1)], ['Mean products', (x) => fix(x.products, 2)],
    ['Card ownership', (x) => pct(x.card)], ['Mean credit score', (x) => fix(x.credit, 0)], ['Mean balance', (x) => (x.balance === null ? 'N/A' : eur(x.balance))],
  ];

  return (
    <>
      <section className="rise flex flex-wrap items-end gap-4 rounded-md border border-card-border bg-card p-4 print:hidden">
        <Threshold label="Premium balance threshold" value={premium} onChange={(n) => { setPremium(n); setPage(0); }} id="input-premium-threshold" />
        <Threshold label="High-salary threshold" value={salaryHigh} onChange={(n) => { setSalaryHigh(n); setPage(0); }} id="input-salary-threshold" />
        <button onClick={() => { setPremium(100000); setSalaryHigh(100000); }} className="h-8 rounded border border-border px-3 text-xs transition hover:border-primary hover:text-primary" data-testid="button-reset-thresholds">Defaults (€100k)</button>
        <p className="text-xs text-muted-foreground md:ml-auto md:max-w-sm">Premium = balance ≥ threshold. Inactive = IsActiveMember 0. Shared filters above also apply.</p>
      </section>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <div className="rounded-md border border-border">
          <div className="border-b border-border bg-muted/50 px-4 py-2 eyebrow">Historical · already exited</div>
          <KpiGrid cols="md:grid-cols-2">
            <Kpi label="Exited premium inactive" value={int(historic.length)} tone="risk" testId="kpi-historic-n" sub={`of ${int(group.n)} premium inactive`} />
            <Kpi label="Group churn" value={pct(group.churn)} tone="risk" testId="kpi-historic-churn" sub={`balance lost ${eurC(sum(historic.map((r) => r.Balance)))}`} />
          </KpiGrid>
        </div>
        <div className="rounded-md border border-primary/40">
          <div className="border-b border-primary/30 bg-accent/60 px-4 py-2 eyebrow !text-accent-foreground">Current · retained outreach candidates</div>
          <KpiGrid cols="md:grid-cols-2">
            <Kpi label="Retained candidates" value={int(candidates.length)} tone="primary" testId="kpi-candidates-n" sub={`balance held ${eurC(sum(candidates.map((r) => r.Balance)))}`} />
            <Kpi label="Salary mismatch flags" value={int(mismatchN)} tone="brass" testId="kpi-mismatch" sub="heuristic, see note" />
          </KpiGrid>
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_1.2fr]">
        <section className="rise overflow-x-auto rounded-md border border-card-border bg-card break-avoid">
          <div className="border-b border-border px-4 py-3"><h3 className="text-sm font-semibold">Exited vs retained, premium inactive</h3><div className="eyebrow mt-0.5">descriptive means · n {int(historic.length)} vs {int(candidates.length)}</div></div>
          <table className="w-full text-sm">
            <thead><tr className="border-b border-border text-left"><th className="eyebrow px-4 py-2 font-normal">Metric</th><th className="eyebrow px-4 py-2 text-right font-normal !text-risk">Exited</th><th className="eyebrow px-4 py-2 text-right font-normal !text-primary">Retained</th></tr></thead>
            <tbody>{rowsCmp.map(([l, f]) => <tr key={l} className="border-b border-border/60 last:border-0 hover:bg-accent/40"><td className="px-4 py-2 text-muted-foreground">{l}</td><td className="num px-4 py-2 text-right">{f(compare.h)}</td><td className="num px-4 py-2 text-right">{f(compare.c)}</td></tr>)}</tbody>
          </table>
        </section>
        <ChartCard title="Premium inactive by geography" unit="Customers, count · exited vs retained" csvName="premium-inactive-by-geography.csv" csv={geoCmp}>
          <GroupedBars unit="count" yLabel="Customers" height={230} data={geoCmp} series={[{ key: 'exited', name: 'Exited (historical)', color: p.c3 }, { key: 'retained', name: 'Retained (candidates)', color: p.c1 }]} />
        </ChartCard>
      </div>

      <div className="mt-4">
        <Note tone="warn">Salary mismatch flag: estimated salary ≥ €{int(salaryHigh)} while balance is under 10% of that salary. This is a heuristic prompt for a conversation, not evidence of funds held elsewhere. There is no verified external affiliation or transaction data.</Note>
      </div>

      <section className="rise mt-4 rounded-md border border-card-border bg-card">
        <div className="flex flex-wrap items-center gap-3 border-b border-border px-4 py-3">
          <div>
            <h3 className="text-sm font-semibold">Outreach candidates</h3>
            <div className="eyebrow mt-0.5">retained · premium · inactive · {int(list.length)} shown</div>
          </div>
          <div className="ml-auto flex flex-wrap items-center gap-2 print:hidden">
            <div className="flex h-8 items-center gap-2 rounded border border-input bg-background px-2 focus-within:border-primary">
              <Search className="h-3.5 w-3.5 text-muted-foreground" />
              <input type="search" value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} placeholder="Surname, ID, country" className="w-44 bg-transparent text-sm outline-none" data-testid="input-search" />
            </div>
            <label className="flex h-8 cursor-pointer items-center gap-1.5 rounded border border-border px-2 text-xs">
              <input type="checkbox" checked={mismatchOnly} onChange={(e) => { setMismatchOnly(e.target.checked); setPage(0); }} className="accent-[hsl(var(--brass))]" data-testid="checkbox-mismatch" /> Mismatch only
            </label>
            <button onClick={exportList} disabled={!list.length} className="flex h-8 items-center gap-1.5 rounded bg-primary px-3 text-xs text-primary-foreground transition active:scale-95 disabled:opacity-40" data-testid="button-export-candidates">
              <Download className="h-3.5 w-3.5" /> Export CSV
            </button>
          </div>
        </div>
        {list.length === 0 ? (
          <div className="px-4 py-14 text-center" data-testid="status-no-candidates">
            <div className="font-serif text-2xl">No candidates, n = 0</div>
            <p className="mt-1 text-sm text-muted-foreground">No retained, inactive customer meets the premium threshold under these filters{q && ' and search'}.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-sm">
              <thead><tr className="border-b border-border text-left">
                {th('CustomerId', 'ID')}{th('Surname', 'Surname')}{th('Geography', 'Geo')}{th('Age', 'Age')}{th('Tenure', 'Tenure')}
                {th('Balance', 'Balance €', true)}{th('EstimatedSalary', 'Salary €', true)}{th('NumOfProducts', 'Prod')}{th('CreditScore', 'Credit')}{th('score', 'Score')}
                <th className="eyebrow px-3 py-2.5 font-normal">Flags</th>
              </tr></thead>
              <tbody>
                {slice.map((c) => (
                  <tr key={`${c.CustomerId}-${c.Year}`} className="border-b border-border/60 transition-colors last:border-0 hover:bg-accent/40" data-testid={`row-candidate-${c.CustomerId}`}>
                    <td className="num px-3 py-2 text-xs text-muted-foreground">{c.CustomerId}</td>
                    <td className="px-3 py-2 font-medium">{c.Surname}</td>
                    <td className="px-3 py-2">{c.Geography}</td>
                    <td className="num px-3 py-2">{c.Age}</td>
                    <td className="num px-3 py-2">{c.Tenure}</td>
                    <td className="num px-3 py-2 text-right">{int(Math.round(c.Balance))}</td>
                    <td className="num px-3 py-2 text-right">{int(Math.round(c.EstimatedSalary))}</td>
                    <td className="num px-3 py-2">{c.NumOfProducts}</td>
                    <td className="num px-3 py-2">{c.CreditScore}</td>
                    <td className="px-3 py-2"><span className="num">{c.score.toFixed(0)}</span> <span className="text-[10px] text-muted-foreground">{tierOf(c.score)}</span></td>
                    <td className="px-3 py-2">
                      <div className="flex gap-1">
                        {c.mismatch && <span className="rounded border border-brass/50 px-1.5 py-0.5 text-[10px] text-brass" title="Heuristic: salary high and balance under 10% of salary">Salary gap</span>}
                        {c.NumOfProducts >= 3 && <span className="rounded border border-risk/40 px-1.5 py-0.5 text-[10px] text-risk">3+ prod</span>}
                        {c.HasCrCard === 1 && <span className="rounded border border-border px-1.5 py-0.5 text-[10px] text-muted-foreground">Card</span>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="flex items-center justify-between border-t border-border px-4 py-2.5 text-xs print:hidden">
          <span className="num text-muted-foreground">{list.length ? `${cur * PAGE + 1}–${Math.min(list.length, cur * PAGE + PAGE)} of ${int(list.length)}` : '0 of 0'}</span>
          <div className="flex items-center gap-1">
            <button onClick={() => setPage(cur - 1)} disabled={cur === 0} className="flex h-7 w-7 items-center justify-center rounded border border-border transition hover:border-primary disabled:opacity-30" data-testid="button-prev-page"><ChevronLeft className="h-3.5 w-3.5" /></button>
            <span className="num px-2">{cur + 1} / {pages}</span>
            <button onClick={() => setPage(cur + 1)} disabled={cur >= pages - 1} className="flex h-7 w-7 items-center justify-center rounded border border-border transition hover:border-primary disabled:opacity-30" data-testid="button-next-page"><ChevronRight className="h-3.5 w-3.5" /></button>
          </div>
        </div>
      </section>
    </>
  );
}

export default function AtRisk() {
  return (
    <>
      <PageHeader eyebrow="04 · At-risk detector" title="High-value, disengaged, still here" lede="Premium-balance inactive customers, split into those who already exited (historical evidence) and those still retained (outreach candidates)." />
      <DataGate><Body /></DataGate>
    </>
  );
}

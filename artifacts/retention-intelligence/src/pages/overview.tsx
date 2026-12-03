import { useMemo } from 'react';
import { Link } from 'wouter';
import { ArrowUpRight, CheckCircle2, XCircle } from 'lucide-react';
import { useAnalysis } from '@/context/analysis';
import { ChartCard, DataGate, Kpi, KpiGrid, Note, PageHeader, usePalette } from '@/components/kit';
import { RateBars, type RateDatum } from '@/components/charts';
import { BALANCE_BANDS, cohort, computeKpis, eur, eurC, fix, groupBy, int, pct, pp, ratePct } from '@/lib/analytics';

function toRate(name: string, rows: Parameters<typeof cohort>[0]): RateDatum {
  const c = cohort(rows);
  return { name, rate: ratePct(c.churn), n: c.n, exited: c.exited };
}

function OverviewBody() {
  const { rows, premium, years, dataset } = useAnalysis();
  const p = usePalette();
  const k = useMemo(() => computeKpis(rows, premium), [rows, premium]);
  const geo = useMemo(() => Array.from(groupBy(rows, (r) => r.Geography)).sort(([a], [b]) => a.localeCompare(b)).map(([g, rs]) => toRate(g, rs)), [rows]);
  const act = useMemo(() => [toRate('Active', rows.filter((r) => r.IsActiveMember === 1)), toRate('Inactive', rows.filter((r) => r.IsActiveMember !== 1))], [rows]);
  const prod = useMemo(() => [1, 2, 3, 4].map((n) => toRate(`${n} product${n > 1 ? 's' : ''}`, rows.filter((r) => r.NumOfProducts === n))), [rows]);
  const bal = useMemo(() => BALANCE_BANDS.map((b) => toRate(b.label, rows.filter((r) => b.test(r.Balance)))), [rows]);
  const yr = useMemo(() => (years.length > 1 ? years.map((y) => toRate(String(y), rows.filter((r) => r.Year === y))) : []), [rows, years]);
  const v = dataset!.validation;

  const csv = (d: RateDatum[], dim: string) => d.map((x) => ({ [dim]: x.name, n: x.n, exited: x.exited, churn_rate_pct: x.rate }));
  const worstGeo = geo.filter((g) => g.n > 0).sort((a, b) => b.rate - a.rate)[0];

  return (
    <>
      <section className="rise grid gap-px overflow-hidden rounded-md border border-border bg-border lg:grid-cols-[1.35fr_1fr]">
        <div className="bg-card p-6">
          <div className="eyebrow">Observed churn · filtered population</div>
          <div className="mt-3 flex flex-wrap items-end gap-x-6 gap-y-2">
            <div className="num text-7xl font-medium leading-none text-risk md:text-8xl" data-testid="text-churn-rate">{pct(k.churn)}</div>
            <div className="pb-2 text-sm text-muted-foreground">
              <span className="num text-foreground">{int(k.active.exited + k.inactive.exited)}</span> exited of <span className="num text-foreground">{int(k.n)}</span> customers
            </div>
          </div>
          <div className="mt-6 h-2 w-full overflow-hidden rounded-full bg-muted">
            <div className="h-full origin-left bg-primary transition-transform duration-700" style={{ transform: `scaleX(${k.retention ?? 0})` }} />
          </div>
          <div className="mt-2 flex justify-between text-xs">
            <span className="text-primary">Retained {pct(k.retention)}</span>
            <span className="text-risk">Exited {pct(k.churn)}</span>
          </div>
          <div className="ledger-rule my-5" />
          <p className="font-serif text-xl leading-snug">
            Inactive members exited at <span className="text-risk">{pct(k.inactive.churn)}</span> against <span className="text-primary">{pct(k.active.churn)}</span> for active members —
            a ratio of <span className="num text-lg">{fix(k.engagementRetentionRatio)}×</span>.
          </p>
          <p className="mt-2 text-xs text-muted-foreground">Observational association in a static snapshot. It describes who left, not why.</p>
        </div>
        <div className="grid grid-cols-2 gap-px bg-border">
          <Kpi label="Retention" value={pct(k.retention)} tone="primary" testId="kpi-retention" sub={`n = ${int(k.n)}`} />
          <Kpi label="Active share" value={pct(k.activeShare)} testId="kpi-active-share" sub={`${int(k.active.n)} active members`} />
          <Kpi label="Premium inactive" value={int(k.premiumInactiveCount)} tone="brass" testId="kpi-premium-inactive" sub={`balance ≥ ${eurC(premium)}, all outcomes`} hint="Customers with balance at or above the premium threshold who are not active members. Includes exited and retained." />
          <Kpi label="Their balances" value={eurC(k.premiumInactiveBalance)} tone="brass" testId="kpi-premium-inactive-balance" sub={eur(k.premiumInactiveBalance)} />
        </div>
      </section>

      <div className="mt-4">
        <KpiGrid cols="md:grid-cols-5">
          <Kpi label="Engagement retention ratio" value={k.engagementRetentionRatio === null ? 'N/A' : `${fix(k.engagementRetentionRatio)}×`} testId="kpi-err" hint="Inactive churn ÷ active churn. N/A when active churn is zero." sub="inactive ÷ active churn" />
          <Kpi label="Product depth index" value={fix(k.productDepthIndex)} testId="kpi-pdi" hint="Mean number of products among retained customers." sub="mean products, retained" />
          <Kpi label="High-balance disengagement" value={pct(k.highBalanceDisengagement)} testId="kpi-hbd" hint="Inactive premium ÷ all premium customers." sub="inactive premium ÷ premium" />
          <Kpi label="Card stickiness" value={pp(k.cardStickinessPp)} testId="kpi-card" hint="Card holder retention minus non-card retention, percentage points." sub="card − no-card retention" />
          <Kpi label="Relationship strength" value={fix(k.relationshipStrengthIndex, 1)} testId="kpi-rsi" hint="Mean rule-based relationship score (0–100). Descriptive heuristic." sub={<Link href="/relationship" className="inline-flex items-center gap-0.5 text-primary hover:underline">heuristic, 0–100 <ArrowUpRight className="h-3 w-3" /></Link>} />
        </KpiGrid>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <ChartCard title="Churn by engagement" unit="Churn rate, % of cohort" csv={csv(act, 'activity')} csvName="churn-by-engagement.csv">
          <RateBars data={act} highlight={(d) => d.name === 'Inactive'} />
        </ChartCard>
        <ChartCard title="Churn by geography" unit="Churn rate, % of cohort" csv={csv(geo, 'geography')} csvName="churn-by-geography.csv"
          footnote={worstGeo ? `Highest observed: ${worstGeo.name} at ${worstGeo.rate.toFixed(1)}% (n = ${int(worstGeo.n)}).` : undefined}>
          <RateBars data={geo} color={p.c4} />
        </ChartCard>
        <ChartCard title="Churn by product count" unit="Churn rate, % of cohort" csv={csv(prod, 'products')} csvName="churn-by-product-count.csv"
          footnote="More products does not mean more loyalty: 3–4 product holders can churn more.">
          <RateBars data={prod} color={p.c2} highlight={(d) => d.rate > (k.churn ?? 1) * 100 * 1.5} />
        </ChartCard>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <ChartCard title="Churn by balance band" unit="Churn rate, % of cohort · balance in EUR (assumed)" csv={csv(bal, 'balance_band')} csvName="churn-by-balance-band.csv">
          <RateBars data={bal} color={p.c1} />
        </ChartCard>
        <section className="rise rounded-md border border-card-border bg-card p-4 break-avoid">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Data validation</h3>
            <Link href="/reports" className="text-xs text-primary hover:underline" data-testid="link-validation">Full methodology</Link>
          </div>
          <dl className="mt-3 divide-y divide-border text-sm">
            {[
              ['Total rows', int(v.totalRows)],
              ['Valid rows', int(v.validRows)],
              ['Rejected rows', int(v.rejectedRows)],
              ['Duplicate IDs', int(v.duplicateIds)],
              ['Missing values', int(v.missingValues)],
            ].map(([a, b]) => (
              <div key={a} className="flex justify-between py-1.5"><dt className="text-muted-foreground">{a}</dt><dd className="num">{b}</dd></div>
            ))}
            <div className="flex items-center justify-between py-1.5">
              <dt className="text-muted-foreground">Binary fields consistent</dt>
              <dd className="flex items-center gap-1">{v.binaryConsistent ? <><CheckCircle2 className="h-3.5 w-3.5 text-primary" /> Yes</> : <><XCircle className="h-3.5 w-3.5 text-risk" /> No</>}</dd>
            </div>
          </dl>
          <p className="mt-3 text-[11px] text-muted-foreground">Label encoding can be checked; whether Exited reflects real-world churn cannot be externally verified.</p>
        </section>
      </div>

      {yr.length > 0 && (
        <div className="mt-4">
          <ChartCard title="Churn by dataset Year" unit="Churn rate, % of cohort · Year field as recorded" csv={csv(yr, 'year')} csvName="churn-by-year.csv">
            <RateBars data={yr} color={p.c4} />
          </ChartCard>
        </div>
      )}

      <div className="mt-6">
        <Note>All figures are recomputed in your browser from the fetched rows and respond to the shared filters. Currency is assumed EUR for display only. This is a static research snapshot, not a live bank feed.</Note>
      </div>
    </>
  );
}

export default function Overview() {
  return (
    <>
      <PageHeader eyebrow="01 · Overview" title="Engagement and churn, as observed" lede="Who left, who stayed, and how engagement lines up with it. Evidence from the snapshot, not assumptions about wealthy customers." />
      <DataGate><OverviewBody /></DataGate>
    </>
  );
}

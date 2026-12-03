import { useMemo } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useAnalysis } from '@/context/analysis';
import { ChartCard, ChartTip, DataGate, Kpi, KpiGrid, PageHeader, usePalette } from '@/components/kit';
import { RateBars, type RateDatum } from '@/components/charts';
import { TIERS, cohort, fix, int, isSticky, mean, pct, ratePct, relationshipScore, tierOf } from '@/lib/analytics';

function Body() {
  const { rows } = useAnalysis();
  const p = usePalette();
  const scored = useMemo(() => rows.map((r) => ({ r, s: relationshipScore(r) })), [rows]);
  const rsi = mean(scored.map((x) => x.s));
  const tiers: RateDatum[] = useMemo(
    () => TIERS.map((t) => {
      const c = cohort(scored.filter((x) => tierOf(x.s) === t).map((x) => x.r));
      return { name: t, rate: ratePct(c.churn), n: c.n, exited: c.exited };
    }),
    [scored],
  );
  const hist = useMemo(
    () => Array.from({ length: 10 }, (_, i) => {
      const lo = i * 10;
      const hi = i === 9 ? 100.0001 : lo + 10;
      const inBin = scored.filter((x) => x.s >= lo && x.s < hi);
      return { name: `${lo}–${i === 9 ? 100 : lo + 9}`, customers: inBin.length };
    }),
    [scored],
  );
  const sticky = cohort(rows.filter(isSticky));
  const nonSticky = cohort(rows.filter((r) => !isSticky(r)));
  const prodScore = [1, 2, 3, 4].map((n) => ({ n, s: mean(scored.filter((x) => x.r.NumOfProducts === n).map((x) => x.s)), c: cohort(rows.filter((r) => r.NumOfProducts === n)) }));

  return (
    <>
      <section className="rise rounded-md border-2 border-brass/50 bg-card p-5">
        <div className="eyebrow !text-brass">Definition · descriptive heuristic, not a validated prediction</div>
        <div className="num mt-3 text-base md:text-lg">
          score = <span className="text-primary">50</span>·active + <span className="text-primary">25</span>·(products = 2) + <span className="text-primary">15</span>·card + <span className="text-primary">10</span>·min(tenure ⁄ 10, 1)
        </div>
        <div className="mt-3 flex flex-wrap gap-2 text-xs">
          {[['Weak', '< 40'], ['Developing', '40–69'], ['Strong', '≥ 70']].map(([a, b]) => (
            <span key={a} className="rounded border border-border px-2 py-1"><b className="font-semibold">{a}</b> <span className="num text-muted-foreground">{b}</span></span>
          ))}
        </div>
        <p className="mt-3 max-w-3xl text-xs leading-relaxed text-muted-foreground">
          Rules were chosen by hand. The Exited label is never used to compute a score; tier churn below is shown only to describe how the rule lines up with observed outcomes.
          The product term rewards exactly two products and is intentionally not monotonic in product count, because 3–4 product holders do not show lower churn in this data.
        </p>
      </section>

      <div className="mt-4">
        <KpiGrid>
          <Kpi label="Relationship strength index" value={fix(rsi, 1)} big testId="kpi-rsi" sub="mean score, 0–100" />
          <Kpi label="Sticky cohort churn" value={pct(sticky.churn)} tone="primary" testId="kpi-sticky-churn" sub={`active + exactly 2 products · n = ${int(sticky.n)}`} />
          <Kpi label="Everyone else" value={pct(nonSticky.churn)} tone="risk" testId="kpi-nonsticky-churn" sub={`n = ${int(nonSticky.n)}`} />
          <Kpi label="Strong tier share" value={pct(rows.length ? tiers[2].n / rows.length : null)} testId="kpi-strong-share" sub={`${int(tiers[2].n)} customers`} />
        </KpiGrid>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <ChartCard title="Observed churn by tier" unit="Churn rate, % of tier" csvName="churn-by-tier.csv"
          csv={tiers.map((t) => ({ tier: t.name, n: t.n, exited: t.exited, churn_rate_pct: t.rate }))}>
          <RateBars data={tiers} color={p.c1} highlight={(d) => d.name === 'Weak'} />
        </ChartCard>
        <ChartCard title="Score distribution" unit="Customers, count · score bins of 10 points" csvName="score-distribution.csv" csv={hist}>
          <ResponsiveContainer width="100%" height={240} debounce={0}>
            <BarChart data={hist} margin={{ top: 8, right: 8, left: 4, bottom: 4 }}>
              <CartesianGrid strokeDasharray="2 4" stroke={p.grid} vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 10, fill: p.tick }} stroke={p.grid} label={{ value: 'Score', position: 'insideBottomRight', fill: p.tick, fontSize: 10, dy: 8 }} />
              <YAxis domain={[0, 'auto']} tick={{ fontSize: 11, fill: p.tick }} stroke={p.grid} width={48} label={{ value: 'Customers', angle: -90, position: 'insideLeft', fill: p.tick, fontSize: 10, dy: 30 }} />
              <Tooltip cursor={{ fill: p.cursor }} isAnimationActive={false} content={<ChartTip fmt={(v: number) => `${int(v)} customers`} />} />
              <Bar dataKey="customers" name="Customers" fill={p.c4} fillOpacity={0.88} radius={[2, 2, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <section className="rise mt-4 overflow-x-auto rounded-md border border-card-border bg-card">
        <div className="border-b border-border px-4 py-3"><h3 className="text-sm font-semibold">Score is not monotonic in product count</h3><div className="eyebrow mt-0.5">mean score vs observed churn per product count</div></div>
        <table className="w-full min-w-[480px] text-sm">
          <thead><tr className="border-b border-border text-left">{['Products', 'n', 'Mean score', 'Observed churn'].map((h) => <th key={h} className="eyebrow px-4 py-2 font-normal">{h}</th>)}</tr></thead>
          <tbody>
            {prodScore.map((x) => (
              <tr key={x.n} className="border-b border-border/60 last:border-0 hover:bg-accent/40">
                <td className="num px-4 py-2">{x.n}</td>
                <td className="num px-4 py-2">{int(x.c.n)}</td>
                <td className="num px-4 py-2">{fix(x.s, 1)}</td>
                <td className="num px-4 py-2">{pct(x.c.churn)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}

export default function Relationship() {
  return (
    <>
      <PageHeader eyebrow="05 · Relationship" title="Rule-based relationship score" lede="A transparent, hand-weighted summary of engagement signals. Useful for triage and conversation, not a churn model." />
      <DataGate><Body /></DataGate>
    </>
  );
}

import { useMemo } from 'react';
import { useAnalysis } from '@/context/analysis';
import { ChartCard, DataGate, Note, PageHeader, usePalette } from '@/components/kit';
import { GroupedBars, RateBars, type RateDatum } from '@/components/charts';
import { AGE_BANDS, BALANCE_BANDS, cohort, int, isSticky, pct, ratePct, type Customer } from '@/lib/analytics';

function Body() {
  const { rows, premium } = useAnalysis();
  const p = usePalette();

  const profiles = useMemo(() => {
    const defs: { name: string; desc: string; test: (c: Customer) => boolean }[] = [
      { name: 'Active members', desc: 'IsActiveMember = 1', test: (c) => c.IsActiveMember === 1 },
      { name: 'Inactive members', desc: 'IsActiveMember = 0', test: (c) => c.IsActiveMember !== 1 },
      { name: 'Sticky', desc: 'Active and exactly 2 products', test: isSticky },
      { name: 'Premium inactive', desc: `Balance ≥ €${int(premium)} and inactive`, test: (c) => c.Balance >= premium && c.IsActiveMember !== 1 },
      { name: 'Zero-balance inactive', desc: 'Balance = 0 and inactive', test: (c) => c.Balance === 0 && c.IsActiveMember !== 1 },
      { name: 'Single-product inactive', desc: '1 product and inactive', test: (c) => c.NumOfProducts === 1 && c.IsActiveMember !== 1 },
      { name: 'Deep holders', desc: '3 or 4 products', test: (c) => c.NumOfProducts >= 3 },
    ];
    return defs.map((d) => {
      const c = cohort(rows.filter(d.test));
      return { ...d, ...c, share: rows.length ? c.n / rows.length : null };
    });
  }, [rows, premium]);

  const profileBars: RateDatum[] = profiles.map((x) => ({ name: x.name, rate: ratePct(x.churn), n: x.n, exited: x.exited }));

  const cross = (bands: { label: string; test: (v: number) => boolean }[], field: 'Balance' | 'Age') =>
    bands.map((b) => {
      const inBand = rows.filter((r) => b.test(r[field]));
      const a = cohort(inBand.filter((r) => r.IsActiveMember === 1));
      const i = cohort(inBand.filter((r) => r.IsActiveMember !== 1));
      return { name: b.label, active: ratePct(a.churn), active_n: a.n, inactive: ratePct(i.churn), inactive_n: i.n };
    });
  const balX = useMemo(() => cross(BALANCE_BANDS, 'Balance'), [rows]); // eslint-disable-line react-hooks/exhaustive-deps
  const ageX = useMemo(() => cross(AGE_BANDS, 'Age'), [rows]); // eslint-disable-line react-hooks/exhaustive-deps
  const series = [
    { key: 'active', name: 'Active churn', color: p.c1 },
    { key: 'inactive', name: 'Inactive churn', color: p.c3 },
  ];

  return (
    <>
      <Note tone="warn">Profiles overlap. A customer can be Inactive, Premium inactive and Single-product inactive at once, so shares do not sum to 100%.</Note>
      <section className="rise mt-4 overflow-x-auto rounded-md border border-card-border bg-card">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="border-b border-border text-left">
              {['Profile', 'Definition', 'n', 'Share', 'Exited', 'Observed churn'].map((h) => <th key={h} className="eyebrow px-4 py-2.5 font-normal">{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {profiles.map((x) => (
              <tr key={x.name} className="border-b border-border/60 transition-colors last:border-0 hover:bg-accent/40" data-testid={`row-profile-${x.name.toLowerCase().replace(/\s+/g, '-')}`}>
                <td className="px-4 py-2.5 font-medium">{x.name}</td>
                <td className="px-4 py-2.5 text-xs text-muted-foreground">{x.desc}</td>
                <td className="num px-4 py-2.5">{int(x.n)}</td>
                <td className="num px-4 py-2.5">{pct(x.share)}</td>
                <td className="num px-4 py-2.5">{int(x.exited)}</td>
                <td className="px-4 py-2.5">
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 w-24 overflow-hidden rounded-full bg-muted"><div className="h-full origin-left bg-risk transition-transform duration-500" style={{ transform: `scaleX(${x.churn ?? 0})` }} /></div>
                    <span className="num">{pct(x.churn)}</span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <div className="mt-4">
        <ChartCard title="Observed churn by engagement profile" unit="Churn rate, % of profile · overlapping cohorts" csvName="churn-by-profile.csv"
          csv={profiles.map((x) => ({ profile: x.name, definition: x.desc, n: x.n, exited: x.exited, churn_rate_pct: ratePct(x.churn) }))}>
          <RateBars data={profileBars} height={280} highlight={(d) => d.name.includes('nactive')} />
        </ChartCard>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <ChartCard title="Balance × activity" unit="Churn rate, % · balance band in EUR (assumed)" csv={balX} csvName="balance-by-activity.csv"
          footnote="Each bar is a separate cohort; hover for its sample size.">
          <GroupedBars data={balX} series={series} yLabel="Churn rate (%)" />
        </ChartCard>
        <ChartCard title="Age × activity" unit="Churn rate, % · age band in years" csv={ageX} csvName="age-by-activity.csv">
          <GroupedBars data={ageX} series={series} yLabel="Churn rate (%)" />
        </ChartCard>
      </div>
    </>
  );
}

export default function Engagement() {
  return (
    <>
      <PageHeader eyebrow="02 · Engagement" title="Engagement profiles" lede="How activity status interacts with balance and age. Each cell reports its own n so thin cohorts are visible, not hidden." />
      <DataGate><Body /></DataGate>
    </>
  );
}

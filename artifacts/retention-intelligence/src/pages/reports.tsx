import { useMemo } from 'react';
import { CheckCircle2, ExternalLink, FileText, XCircle } from 'lucide-react';
import { useAnalysis } from '@/context/analysis';
import { DataGate, PageHeader } from '@/components/kit';
import { cohort, computeKpis, eurC, fix, int, isSticky, pct, pp, relationshipScore, tierOf, TIERS } from '@/lib/analytics';

const BASE = import.meta.env.BASE_URL;

function Body() {
  const { rows, premium, dataset, filtersActive, years } = useAnalysis();
  const k = useMemo(() => computeKpis(rows, premium), [rows, premium]);
  const prod = [1, 2, 3, 4].map((n) => ({ n, c: cohort(rows.filter((r) => r.NumOfProducts === n)) }));
  const sticky = cohort(rows.filter(isSticky));
  const tiers = TIERS.map((t) => ({ t, c: cohort(rows.filter((r) => tierOf(relationshipScore(r)) === t)) }));
  const retainedPI = rows.filter((r) => r.Balance >= premium && r.IsActiveMember !== 1 && r.Exited !== 1);
  const v = dataset!.validation;

  const findings = [
    `Observed churn is ${pct(k.churn)} across ${int(k.n)} customers; active members churned at ${pct(k.active.churn)} (n = ${int(k.active.n)}) versus ${pct(k.inactive.churn)} for inactive members (n = ${int(k.inactive.n)}). Engagement retention ratio: ${k.engagementRetentionRatio === null ? 'N/A' : fix(k.engagementRetentionRatio) + '×'}.`,
    `Product depth is not monotonic with loyalty: churn by product count was ${prod.map((x) => `${x.n}: ${pct(x.c.churn)} (n=${int(x.c.n)})`).join('; ')}.`,
    `The sticky cohort (active and exactly two products) showed ${pct(sticky.churn)} observed churn on n = ${int(sticky.n)}.`,
    `${pct(k.highBalanceDisengagement)} of premium-balance customers (≥ ${eurC(premium)}) are inactive; ${int(retainedPI.length)} of them are still retained and hold ${eurC(retainedPI.reduce((a, b) => a + b.Balance, 0))}.`,
    `Card stickiness is ${pp(k.cardStickinessPp)}: credit-card ownership shows little association with retention in this snapshot.`,
    `Relationship tiers: ${tiers.map((x) => `${x.t} ${pct(x.c.churn)} (n=${int(x.c.n)})`).join('; ')}. The score is a descriptive heuristic.`,
  ];

  const method = [
    ['Observational, not causal', 'Every figure is an association within one static snapshot. Inactivity co-occurring with exit does not show that reactivation would prevent exit.'],
    ['No transaction histories', 'There are no dated events, so no time series, cohort timing or behavioural sequences are inferred.' + (years.length > 1 ? ' The Year field is shown only as recorded.' : '')],
    ['Unknown product types', 'NumOfProducts is a count. Named bundles and cross-sell paths cannot be inferred.'],
    ['No external affiliation', 'No verified links to households, employers or other institutions. The salary–balance mismatch is a heuristic flag only.'],
    ['Currency', 'Monetary fields are displayed as EUR by assumption; no conversion is applied.'],
    ['Label integrity', 'Binary encoding of Exited, HasCrCard and IsActiveMember can be checked. Whether Exited reflects ground-truth churn cannot be externally verified.'],
    ['Relationship score', '50·active + 25·(products = 2) + 15·card + 10·min(tenure/10, 1). Hand-set weights, Exited never used, not validated as a predictor.'],
    ['Small cohorts', 'Every rate is reported with n. Empty cohorts show N/A rather than 0%.'],
  ];

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
      <div className="space-y-6">
        <section className="rise rounded-md border border-card-border bg-card p-6">
          <div className="eyebrow">Executive summary</div>
          <p className="mt-3 font-serif text-2xl leading-snug">
            Disengagement, not wealth, is the clearest line between customers who stayed and those who left. Inactive members exited at {pct(k.inactive.churn)}, and {int(retainedPI.length)} premium-balance inactive customers remain reachable.
          </p>
          {filtersActive && <p className="mt-3 text-xs text-brass">Filters are active: figures describe the filtered population of {int(rows.length)}.</p>}
        </section>

        <section className="rise rounded-md border border-card-border bg-card">
          <div className="border-b border-border px-6 py-3 eyebrow">Research findings</div>
          <ol className="divide-y divide-border">
            {findings.map((f, i) => (
              <li key={i} className="flex gap-4 px-6 py-3.5 text-sm leading-relaxed transition-colors hover:bg-accent/30" data-testid={`text-finding-${i}`}>
                <span className="num pt-0.5 text-xs text-brass">{String(i + 1).padStart(2, '0')}</span><span>{f}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className="rise rounded-md border border-card-border bg-card">
          <div className="border-b border-border px-6 py-3 eyebrow">Methodology and limits</div>
          <dl className="grid gap-px bg-border md:grid-cols-2">
            {method.map(([t, d]) => (
              <div key={t} className="bg-card px-6 py-4"><dt className="text-sm font-semibold">{t}</dt><dd className="mt-1 text-xs leading-relaxed text-muted-foreground">{d}</dd></div>
            ))}
          </dl>
        </section>
      </div>

      <aside className="space-y-4">
        <section className="rounded-md border border-card-border bg-card p-4">
          <div className="eyebrow">Downloads</div>
          {[['Research paper', 'reports/research-paper.html', 'link-research-paper'], ['Executive summary', 'reports/executive-summary.html', 'link-executive-summary']].map(([l, h, id]) => (
            <a key={h} href={`${BASE}${h}`} target="_blank" rel="noreferrer" data-testid={id}
              className="group mt-3 flex items-center gap-3 rounded border border-border p-3 transition hover:border-primary">
              <FileText className="h-4 w-4 text-primary" />
              <span className="text-sm">{l}</span>
              <ExternalLink className="ml-auto h-3.5 w-3.5 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </a>
          ))}
          <p className="mt-3 text-[11px] text-muted-foreground">Static documents generated from the full dataset, independent of on-screen filters.</p>
        </section>
        <section className="rounded-md border border-card-border bg-card p-4">
          <div className="eyebrow">Data validation</div>
          <dl className="mt-2 divide-y divide-border text-sm">
            {[['Total rows', v.totalRows], ['Valid', v.validRows], ['Rejected', v.rejectedRows], ['Duplicate IDs', v.duplicateIds], ['Missing values', v.missingValues]].map(([a, b]) => (
              <div key={a} className="flex justify-between py-1.5"><dt className="text-muted-foreground">{a}</dt><dd className="num">{int(b as number)}</dd></div>
            ))}
            <div className="flex justify-between py-1.5"><dt className="text-muted-foreground">Binary consistent</dt><dd>{v.binaryConsistent ? <CheckCircle2 className="h-4 w-4 text-primary" /> : <XCircle className="h-4 w-4 text-risk" />}</dd></div>
          </dl>
          {v.notes.length > 0 && <ul className="mt-3 space-y-1.5 text-[11px] leading-relaxed text-muted-foreground">{v.notes.map((n, i) => <li key={i} className="border-l-2 border-brass/50 pl-2">{n}</li>)}</ul>}
          <p className="mt-3 text-[11px] text-muted-foreground">Source: {dataset!.source}. Research snapshot, not a live bank feed.</p>
        </section>
      </aside>
    </div>
  );
}

export default function Reports() {
  return (
    <>
      <PageHeader eyebrow="06 · Reports" title="Findings and method" lede="What the snapshot shows, how it was computed, and what it cannot tell you." />
      <DataGate><Body /></DataGate>
    </>
  );
}

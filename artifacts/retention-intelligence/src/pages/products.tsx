import { useMemo } from 'react';
import { useAnalysis } from '@/context/analysis';
import { ChartCard, DataGate, Kpi, KpiGrid, Note, PageHeader, usePalette } from '@/components/kit';
import { GroupedBars, RateBars, type RateDatum } from '@/components/charts';
import { cohort, computeKpis, fix, int, pct, pp, ratePct } from '@/lib/analytics';

function Body() {
  const { rows, premium } = useAnalysis();
  const p = usePalette();
  const k = useMemo(() => computeKpis(rows, premium), [rows, premium]);
  const byProd = useMemo(
    () => [1, 2, 3, 4].map((n) => {
      const c = cohort(rows.filter((r) => r.NumOfProducts === n));
      return { name: `${n}`, rate: ratePct(c.churn), n: c.n, exited: c.exited, retained: c.n - c.exited };
    }),
    [rows],
  );
  const card = useMemo(() => {
    const yes = cohort(rows.filter((r) => r.HasCrCard === 1));
    const no = cohort(rows.filter((r) => r.HasCrCard !== 1));
    return { yes, no };
  }, [rows]);
  const cardBars: RateDatum[] = [
    { name: 'Card holders', rate: ratePct(card.yes.churn), n: card.yes.n, exited: card.yes.exited },
    { name: 'No card', rate: ratePct(card.no.churn), n: card.no.n, exited: card.no.exited },
  ];
  const mix = useMemo(
    () => [1, 2, 3, 4].map((n) => {
      const inP = rows.filter((r) => r.NumOfProducts === n);
      const y = cohort(inP.filter((r) => r.HasCrCard === 1));
      const nn = cohort(inP.filter((r) => r.HasCrCard !== 1));
      return { name: `${n} product${n > 1 ? 's' : ''}`, card: ratePct(y.churn), card_n: y.n, nocard: ratePct(nn.churn), nocard_n: nn.n };
    }),
    [rows],
  );
  const countMix = mix.map((m) => ({ name: m.name, card: m.card_n, nocard: m.nocard_n }));

  return (
    <>
      <KpiGrid>
        <Kpi label="Product depth index" value={fix(k.productDepthIndex)} testId="kpi-pdi" sub="mean products among retained" />
        <Kpi label="Card stickiness" value={pp(k.cardStickinessPp)} tone={k.cardStickinessPp !== null && Math.abs(k.cardStickinessPp) < 1 ? 'default' : 'primary'} testId="kpi-card-stickiness" sub="card − no-card retention" />
        <Kpi label="Card ownership" value={pct(rows.length ? card.yes.n / rows.length : null)} testId="kpi-card-ownership" sub={`${int(card.yes.n)} of ${int(rows.length)}`} />
        <Kpi label="2-product churn" value={pct(byProd[1].n ? byProd[1].exited / byProd[1].n : null)} tone="primary" testId="kpi-two-product" sub={`n = ${int(byProd[1].n)}`} />
      </KpiGrid>

      <div className="mt-4">
        <Note tone="warn">Product types are not identified in the dataset, so named bundles (mortgage + savings, for example) cannot be inferred. In this snapshot 3–4 product holders may churn far more than 2-product holders: more products is not assumed to mean more loyalty.</Note>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <ChartCard title="Churn by number of products" unit="Churn rate, % · x-axis: product count" csvName="churn-by-products.csv"
          csv={byProd.map((b) => ({ products: b.name, n: b.n, exited: b.exited, churn_rate_pct: b.rate }))}
          footnote={byProd.filter((b) => b.n > 0 && b.n < 100).length ? 'Some product cohorts have n < 100; treat their rates with caution.' : 'All product cohorts n ≥ 100.'}>
          <RateBars data={byProd} color={p.c2} highlight={(d) => Number(d.name) >= 3} />
        </ChartCard>
        <ChartCard title="Customers by product count" unit="Customers, count" csvName="customers-by-products.csv"
          csv={byProd.map((b) => ({ products: b.name, retained: b.retained, exited: b.exited }))}>
          <GroupedBars unit="count" yLabel="Customers" data={byProd.map((b) => ({ name: b.name, retained: b.retained, exited: b.exited }))}
            series={[{ key: 'retained', name: 'Retained', color: p.c1 }, { key: 'exited', name: 'Exited', color: p.c3 }]} />
        </ChartCard>
        <ChartCard title="Credit card ownership: churn" unit="Churn rate, % of cohort" csvName="churn-by-card.csv"
          csv={cardBars.map((b) => ({ group: b.name, n: b.n, exited: b.exited, churn_rate_pct: b.rate }))}>
          <RateBars data={cardBars} color={p.c4} />
        </ChartCard>
        <ChartCard title="Card mix within product depth" unit="Customers, count" csvName="card-mix-by-products.csv" csv={countMix}>
          <GroupedBars unit="count" yLabel="Customers" data={countMix}
            series={[{ key: 'card', name: 'Has card', color: p.c4 }, { key: 'nocard', name: 'No card', color: p.c5 }]} />
        </ChartCard>
      </div>
      <div className="mt-4">
        <ChartCard title="Churn by product depth and card ownership" unit="Churn rate, % · hover for n" csvName="churn-products-card.csv" csv={mix}>
          <GroupedBars data={mix} yLabel="Churn rate (%)"
            series={[{ key: 'card', name: 'Has card', color: p.c4 }, { key: 'nocard', name: 'No card', color: p.c5 }]} />
        </ChartCard>
      </div>
    </>
  );
}

export default function Products() {
  return (
    <>
      <PageHeader eyebrow="03 · Products" title="Product depth and card mix" lede="Product count and credit-card ownership against observed churn. Depth is a count, not a portfolio: the dataset does not say which products." />
      <DataGate><Body /></DataGate>
    </>
  );
}

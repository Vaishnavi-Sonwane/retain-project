import { Bar, BarChart, CartesianGrid, Cell, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ChartTip, usePalette } from '@/components/kit';
import { int } from '@/lib/analytics';

export interface RateDatum {
  name: string;
  rate: number; // percent 0-100
  n: number;
  exited: number;
}

export function RateBars({ data, color, height = 240, highlight, yLabel = 'Churn rate (%)' }: { data: RateDatum[]; color?: string; height?: number; highlight?: (d: RateDatum) => boolean; yLabel?: string }) {
  const p = usePalette();
  const fill = color ?? p.c1;
  return (
    <ResponsiveContainer width="100%" height={height} debounce={0}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: 4, bottom: 4 }}>
        <CartesianGrid strokeDasharray="2 4" stroke={p.grid} vertical={false} />
        <XAxis dataKey="name" tick={{ fontSize: 11, fill: p.tick }} stroke={p.grid} />
        <YAxis domain={[0, 'auto']} tickFormatter={(v) => `${v}%`} tick={{ fontSize: 11, fill: p.tick }} stroke={p.grid} width={44}
          label={{ value: yLabel, angle: -90, position: 'insideLeft', fill: p.tick, fontSize: 10, dy: 40 }} />
        <Tooltip cursor={{ fill: p.cursor }} isAnimationActive={false}
          content={<ChartTip fmt={(v: number) => `${v.toFixed(1)}%`} extra={(r: RateDatum) => `n = ${int(r.n)} · exited ${int(r.exited)}`} />} />
        <Bar dataKey="rate" name="Churn rate" radius={[2, 2, 0, 0]} isAnimationActive={false} maxBarSize={56}>
          {data.map((d, i) => <Cell key={i} fill={highlight?.(d) ? p.c3 : fill} fillOpacity={0.88} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function GroupedBars({ data, series, height = 260, unit = '%', yLabel }: { data: Record<string, string | number>[]; series: { key: string; name: string; color: string }[]; height?: number; unit?: string; yLabel: string }) {
  const p = usePalette();
  return (
    <ResponsiveContainer width="100%" height={height} debounce={0}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: 4, bottom: 4 }}>
        <CartesianGrid strokeDasharray="2 4" stroke={p.grid} vertical={false} />
        <XAxis dataKey="name" tick={{ fontSize: 11, fill: p.tick }} stroke={p.grid} />
        <YAxis domain={[0, 'auto']} tickFormatter={(v) => (unit === '%' ? `${v}%` : int(v))} tick={{ fontSize: 11, fill: p.tick }} stroke={p.grid} width={48}
          label={{ value: yLabel, angle: -90, position: 'insideLeft', fill: p.tick, fontSize: 10, dy: 40 }} />
        <Tooltip cursor={{ fill: p.cursor }} isAnimationActive={false}
          content={<ChartTip fmt={(v: number, e: { dataKey: string; payload: Record<string, number> }) => (unit === '%' ? `${v.toFixed(1)}% (n=${int(e.payload[`${e.dataKey}_n`] ?? 0)})` : int(v))} />} />
        <Legend iconType="square" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
        {series.map((s) => <Bar key={s.key} dataKey={s.key} name={s.name} fill={s.color} fillOpacity={0.88} radius={[2, 2, 0, 0]} isAnimationActive={false} maxBarSize={36} />)}
      </BarChart>
    </ResponsiveContainer>
  );
}

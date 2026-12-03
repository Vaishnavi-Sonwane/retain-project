import type { ReactNode } from 'react';
import { AlertTriangle, Download, Info, RotateCw, SearchX } from 'lucide-react';
import { useAnalysis } from '@/context/analysis';
import { downloadCsv } from '@/lib/analytics';
import { cn } from '@/lib/utils';

export function usePalette() {
  const { isDark } = useAnalysis();
  return isDark
    ? { c1: '#3fbfb2', c2: '#e0a94a', c3: '#e8657a', c4: '#8fa6c4', c5: '#5f7480', grid: 'rgba(255,255,255,0.07)', tick: '#8f99a6', cursor: 'rgba(255,255,255,0.05)' }
    : { c1: '#1b6b66', c2: '#bf8424', c3: '#ae2f45', c4: '#2c4563', c5: '#8aa3ad', grid: '#e4ddd0', tick: '#5d6773', cursor: 'rgba(20,30,40,0.05)' };
}

export function PageHeader({ eyebrow, title, lede, children }: { eyebrow: string; title: string; lede: string; children?: ReactNode }) {
  return (
    <header className="rise mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
      <div className="max-w-2xl">
        <div className="eyebrow mb-2">{eyebrow}</div>
        <h1 className="font-serif text-4xl leading-none tracking-tight md:text-[44px]" data-testid="text-page-title">{title}</h1>
        <p className="mt-3 text-sm text-muted-foreground">{lede}</p>
      </div>
      {children}
    </header>
  );
}

export function Kpi({ label, value, sub, tone = 'default', hint, testId, big }: { label: string; value: string; sub?: ReactNode; tone?: 'default' | 'risk' | 'brass' | 'primary'; hint?: string; testId: string; big?: boolean }) {
  const toneCls = { default: '', risk: 'text-risk', brass: 'text-brass', primary: 'text-primary' }[tone];
  return (
    <div className="group relative bg-card p-4 transition-colors hover:bg-accent/40 break-avoid" title={hint}>
      <div className="eyebrow flex items-center gap-1.5">
        {label}
        {hint && <Info className="h-3 w-3 opacity-50 transition-opacity group-hover:opacity-100" />}
      </div>
      <div className={cn('num mt-2 font-medium', big ? 'text-4xl' : 'text-2xl', toneCls)} data-testid={testId}>{value}</div>
      {sub && <div className="mt-1 text-xs text-muted-foreground">{sub}</div>}
    </div>
  );
}

export function KpiGrid({ children, cols = 'md:grid-cols-4' }: { children: ReactNode; cols?: string }) {
  return <div className={cn('grid grid-cols-2 gap-px overflow-hidden rounded-md border border-border bg-border', cols)}>{children}</div>;
}

export function ChartCard({ title, unit, csv, csvName, children, footnote, className }: { title: string; unit: string; csv: Record<string, unknown>[]; csvName: string; children: ReactNode; footnote?: ReactNode; className?: string }) {
  return (
    <section className={cn('rise rounded-md border border-card-border bg-card break-avoid', className)}>
      <div className="flex items-start justify-between gap-3 border-b border-border px-4 py-3">
        <div>
          <h3 className="text-sm font-semibold">{title}</h3>
          <div className="eyebrow mt-0.5">{unit}</div>
        </div>
        <button
          onClick={() => downloadCsv(csvName, csv)}
          disabled={!csv.length}
          className="print:hidden flex h-7 items-center gap-1 rounded border border-border px-2 text-[11px] text-muted-foreground transition hover:border-primary hover:text-primary active:scale-95 disabled:opacity-40"
          aria-label={`Export ${title} as CSV`}
          data-testid={`button-export-${csvName.replace('.csv', '')}`}
        >
          <Download className="h-3 w-3" /> CSV
        </button>
      </div>
      <div className="p-4">{children}</div>
      {footnote && <div className="border-t border-border px-4 py-2 text-[11px] text-muted-foreground">{footnote}</div>}
    </section>
  );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function ChartTip({ active, payload, label, fmt, extra }: any) {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload ?? {};
  return (
    <div className="rounded border border-popover-border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md">
      <div className="mb-1 font-semibold">{label ?? row.name}</div>
      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
      {payload.map((p: any, i: number) => (
        <div key={i} className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-sm" style={{ background: p.color ?? p.fill }} />
          <span className="text-muted-foreground">{p.name}</span>
          <span className="num ml-auto pl-4 font-medium">{fmt ? fmt(p.value, p) : p.value}</span>
        </div>
      ))}
      {extra && <div className="mt-1 border-t border-border pt-1 text-muted-foreground">{extra(row)}</div>}
    </div>
  );
}

export function Note({ children, tone = 'info' }: { children: ReactNode; tone?: 'info' | 'warn' }) {
  return (
    <div className={cn('flex gap-2.5 rounded-md border px-3.5 py-2.5 text-xs leading-relaxed', tone === 'warn' ? 'border-brass/40 bg-brass/8' : 'border-primary/25 bg-accent/50')}>
      {tone === 'warn' ? <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brass" /> : <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />}
      <div>{children}</div>
    </div>
  );
}

function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded bg-muted', className)} />;
}

export function DataGate({ children }: { children: ReactNode }) {
  const { isLoading, isError, refetch, all, rows, resetFilters } = useAnalysis();
  if (isLoading)
    return (
      <div className="space-y-6" data-testid="status-loading">
        <Skeleton className="h-16 w-2/3" />
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-24" />)}</div>
        <div className="grid gap-4 md:grid-cols-2"><Skeleton className="h-72" /><Skeleton className="h-72" /></div>
      </div>
    );
  if (isError)
    return (
      <div className="mx-auto mt-16 max-w-md rounded-md border border-risk/40 bg-card p-8 text-center" data-testid="status-error">
        <AlertTriangle className="mx-auto h-6 w-6 text-risk" />
        <h2 className="mt-3 font-serif text-2xl">The dataset did not load</h2>
        <p className="mt-2 text-sm text-muted-foreground">The customer snapshot endpoint returned an error. No figures are shown rather than stale or partial ones.</p>
        <button onClick={refetch} className="mt-5 inline-flex items-center gap-2 rounded bg-primary px-4 py-2 text-sm text-primary-foreground transition active:scale-95" data-testid="button-retry">
          <RotateCw className="h-3.5 w-3.5" /> Retry
        </button>
      </div>
    );
  if (!all.length)
    return (
      <div className="mx-auto mt-16 max-w-md text-center" data-testid="status-empty-dataset">
        <SearchX className="mx-auto h-6 w-6 text-muted-foreground" />
        <h2 className="mt-3 font-serif text-2xl">Dataset is empty</h2>
        <p className="mt-2 text-sm text-muted-foreground">The source returned zero valid customer rows.</p>
      </div>
    );
  if (!rows.length)
    return (
      <div className="mx-auto mt-16 max-w-md rounded-md border border-dashed border-border p-8 text-center" data-testid="status-empty-filter">
        <SearchX className="mx-auto h-6 w-6 text-muted-foreground" />
        <h2 className="mt-3 font-serif text-2xl">No customers match</h2>
        <p className="mt-2 text-sm text-muted-foreground">n = 0 under the current filters. Every rate would be N/A, so nothing is charted.</p>
        <button onClick={resetFilters} className="mt-5 rounded border border-border px-4 py-2 text-sm transition hover:border-primary hover:text-primary" data-testid="button-reset-empty">Reset filters</button>
      </div>
    );
  return <>{children}</>;
}

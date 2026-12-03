import { useState, type ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import { Activity, BarChart3, FileText, Layers, Menu, Moon, Printer, RotateCw, ShieldAlert, SlidersHorizontal, Sun, Waypoints, X } from 'lucide-react';
import { Slider } from '@/components/ui/slider';
import { useAnalysis, type Activity as ActivityT } from '@/context/analysis';
import { eurC, int } from '@/lib/analytics';
import { cn } from '@/lib/utils';

const NAV = [
  { href: '/', label: 'Overview', code: '01', icon: BarChart3 },
  { href: '/engagement', label: 'Engagement', code: '02', icon: Activity },
  { href: '/products', label: 'Products', code: '03', icon: Layers },
  { href: '/at-risk', label: 'At-risk detector', code: '04', icon: ShieldAlert },
  { href: '/relationship', label: 'Relationship score', code: '05', icon: Waypoints },
  { href: '/reports', label: 'Reports', code: '06', icon: FileText },
];

function Brand() {
  return (
    <div className="flex items-center gap-2.5">
      <svg viewBox="0 0 28 28" className="h-7 w-7" aria-hidden>
        <rect x="1" y="1" width="26" height="26" rx="3" fill="none" stroke="currentColor" strokeOpacity=".35" />
        <path d="M7 20V8h7a4 4 0 010 8H7m7 0l6 4" fill="none" stroke="hsl(var(--sidebar-primary))" strokeWidth="2" />
      </svg>
      <div>
        <div className="font-serif text-2xl leading-none text-sidebar-accent-foreground">Retain</div>
        <div className="eyebrow !text-[9px] !text-sidebar-foreground/60">Relationship intelligence</div>
      </div>
    </div>
  );
}

function Nav({ onNav }: { onNav?: () => void }) {
  const [loc] = useLocation();
  return (
    <nav className="mt-8 space-y-0.5">
      {NAV.map((n) => {
        const on = loc === n.href;
        return (
          <Link key={n.href} href={n.href} onClick={onNav} data-testid={`link-nav-${n.label.toLowerCase().replace(/\s+/g, '-')}`}
            className={cn('group flex items-center gap-3 rounded px-3 py-2 text-sm transition-colors', on ? 'bg-sidebar-accent text-sidebar-accent-foreground' : 'text-sidebar-foreground/75 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground')}>
            <span className={cn('num text-[10px] transition-colors', on ? 'text-sidebar-primary' : 'text-sidebar-foreground/40 group-hover:text-sidebar-primary')}>{n.code}</span>
            <n.icon className="h-3.5 w-3.5 opacity-70" />
            <span>{n.label}</span>
            {on && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-sidebar-primary" />}
          </Link>
        );
      })}
    </nav>
  );
}

function SideFoot() {
  const { dataset, all } = useAnalysis();
  return (
    <div className="mt-auto space-y-2 border-t border-sidebar-border pt-4 text-[11px] text-sidebar-foreground/60">
      <div className="eyebrow !text-sidebar-foreground/50">Source</div>
      <div className="leading-snug" data-testid="text-source">{dataset?.source ?? 'Loading snapshot'}</div>
      <div className="num">{int(all.length)} validated rows · static snapshot</div>
    </div>
  );
}

function FilterBar() {
  const { filters, setFilters, resetFilters, filtersActive, geographies, maxBalance, maxSalary, rows, all } = useAnalysis();
  const [open, setOpen] = useState(false);
  const balMax = Math.max(10000, Math.ceil(maxBalance / 10000) * 10000);
  const salMax = Math.max(10000, Math.ceil(maxSalary / 10000) * 10000);
  const acts: ActivityT[] = ['all', 'active', 'inactive'];
  return (
    <div className="print:hidden border-b border-border bg-card/70 backdrop-blur">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 px-4 py-3 md:px-8">
        <button onClick={() => setOpen((o) => !o)} className="flex items-center gap-2 text-xs font-medium md:hidden" data-testid="button-toggle-filters">
          <SlidersHorizontal className="h-3.5 w-3.5" /> Filters
        </button>
        <div className={cn('w-full flex-wrap items-center gap-x-6 gap-y-3 md:flex md:w-auto md:flex-1', open ? 'flex' : 'hidden')}>
          <label className="flex items-center gap-2">
            <span className="eyebrow">Geography</span>
            <select value={filters.geography} onChange={(e) => setFilters({ geography: e.target.value })} className="h-7 rounded border border-input bg-background px-2 text-xs" data-testid="select-geography">
              <option value="all">All</option>
              {geographies.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
          </label>
          <div className="flex items-center gap-2">
            <span className="eyebrow">Activity</span>
            <div className="flex rounded border border-input p-0.5">
              {acts.map((a) => (
                <button key={a} onClick={() => setFilters({ activity: a })} data-testid={`button-activity-${a}`}
                  className={cn('rounded-sm px-2 py-0.5 text-xs capitalize transition-colors', filters.activity === a ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}>{a}</button>
              ))}
            </div>
          </div>
          <div className="flex w-40 items-center gap-2">
            <span className="eyebrow shrink-0">Products</span>
            <Slider min={1} max={4} step={1} value={[filters.prodMin, filters.prodMax]} onValueChange={([a, b]) => setFilters({ prodMin: a, prodMax: b })} data-testid="slider-products" />
            <span className="num shrink-0 text-xs">{filters.prodMin}–{filters.prodMax}</span>
          </div>
          <div className="flex w-48 items-center gap-2">
            <span className="eyebrow shrink-0">Bal ≥</span>
            <Slider min={0} max={balMax} step={5000} value={[filters.balanceMin]} onValueChange={([v]) => setFilters({ balanceMin: v })} data-testid="slider-balance-min" />
            <span className="num w-12 shrink-0 text-xs">{eurC(filters.balanceMin)}</span>
          </div>
          <div className="flex w-48 items-center gap-2">
            <span className="eyebrow shrink-0">Sal ≥</span>
            <Slider min={0} max={salMax} step={5000} value={[filters.salaryMin]} onValueChange={([v]) => setFilters({ salaryMin: v })} data-testid="slider-salary-min" />
            <span className="num w-12 shrink-0 text-xs">{eurC(filters.salaryMin)}</span>
          </div>
        </div>
        <div className="ml-auto flex items-center gap-3">
          <span className="num text-xs text-muted-foreground" data-testid="text-filtered-n">n = {int(rows.length)}<span className="opacity-60"> / {int(all.length)}</span></span>
          <button onClick={resetFilters} disabled={!filtersActive} className="h-7 rounded border border-border px-2.5 text-xs transition hover:border-primary hover:text-primary disabled:opacity-40" data-testid="button-reset-filters">Reset</button>
        </div>
      </div>
    </div>
  );
}

function TopBar({ onMenu }: { onMenu: () => void }) {
  const { refetch, isFetching, isDark, toggleDark, dataUpdatedAt } = useAnalysis();
  const ts = dataUpdatedAt ? new Date(dataUpdatedAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : null;
  const btn = 'flex h-8 items-center gap-1.5 rounded border border-border bg-card px-2.5 text-xs transition hover:border-primary hover:text-primary active:scale-95';
  return (
    <div className="flex items-center gap-2 px-4 py-3 md:px-8 print:hidden">
      <button onClick={onMenu} className="md:hidden" aria-label="Open navigation" data-testid="button-menu"><Menu className="h-5 w-5" /></button>
      <div className="eyebrow hidden sm:block">Snapshot analysis · auto refresh off{ts && <> · loaded {ts}</>}</div>
      <div className="ml-auto flex items-center gap-2">
        <button onClick={refetch} disabled={isFetching} className={btn} data-testid="button-refresh"><RotateCw className={cn('h-3.5 w-3.5', isFetching && 'animate-spin')} /> Refresh</button>
        <button onClick={() => window.print()} className={btn} data-testid="button-print"><Printer className="h-3.5 w-3.5" /> PDF</button>
        <button onClick={toggleDark} className={btn} aria-label="Toggle dark mode" data-testid="button-theme">{isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}</button>
      </div>
    </div>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const [mobile, setMobile] = useState(false);
  return (
    <div className="grain flex min-h-[100dvh]">
      <aside className="sticky top-0 hidden h-[100dvh] w-60 shrink-0 flex-col bg-sidebar p-5 text-sidebar-foreground md:flex">
        <Brand />
        <Nav />
        <SideFoot />
      </aside>
      {mobile && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMobile(false)} />
          <aside className="relative flex h-full w-64 flex-col bg-sidebar p-5 text-sidebar-foreground">
            <button onClick={() => setMobile(false)} className="absolute right-4 top-5" aria-label="Close navigation"><X className="h-4 w-4" /></button>
            <Brand />
            <Nav onNav={() => setMobile(false)} />
            <SideFoot />
          </aside>
        </div>
      )}
      <div className="min-w-0 flex-1">
        <TopBar onMenu={() => setMobile(true)} />
        <FilterBar />
        <main className="mx-auto max-w-[1400px] px-4 py-6 md:px-8 md:py-8">{children}</main>
      </div>
    </div>
  );
}

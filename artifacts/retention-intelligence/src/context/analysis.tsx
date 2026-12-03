import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useGetBankCustomers, getGetBankCustomersQueryKey, type BankDataset } from '@workspace/api-client-react';
import type { Customer } from '@/lib/analytics';

export type Activity = 'all' | 'active' | 'inactive';
export interface Filters {
  geography: string;
  activity: Activity;
  prodMin: number;
  prodMax: number;
  balanceMin: number;
  salaryMin: number;
}
export const DEFAULT_FILTERS: Filters = { geography: 'all', activity: 'all', prodMin: 1, prodMax: 4, balanceMin: 0, salaryMin: 0 };

interface Ctx {
  dataset: BankDataset | undefined;
  all: Customer[];
  rows: Customer[];
  isLoading: boolean;
  isError: boolean;
  isFetching: boolean;
  dataUpdatedAt: number;
  refetch: () => void;
  filters: Filters;
  setFilters: (f: Partial<Filters>) => void;
  resetFilters: () => void;
  filtersActive: boolean;
  geographies: string[];
  years: number[];
  maxBalance: number;
  maxSalary: number;
  premium: number;
  setPremium: (n: number) => void;
  salaryHigh: number;
  setSalaryHigh: (n: number) => void;
  isDark: boolean;
  toggleDark: () => void;
}

const AnalysisContext = createContext<Ctx | null>(null);

export function AnalysisProvider({ children }: { children: ReactNode }) {
  const q = useGetBankCustomers({
    query: {
      queryKey: getGetBankCustomersQueryKey(),
      staleTime: 5 * 60 * 1000,
      refetchOnWindowFocus: false,
      refetchInterval: false,
    },
  });
  const [filters, setF] = useState<Filters>(DEFAULT_FILTERS);
  const [premium, setPremium] = useState(100000);
  const [salaryHigh, setSalaryHigh] = useState(100000);
  const [isDark, setDark] = useState(() => typeof window !== 'undefined' && localStorage.getItem('retain-theme') === 'dark');

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    localStorage.setItem('retain-theme', isDark ? 'dark' : 'light');
  }, [isDark]);

  const all = useMemo(() => q.data?.customers ?? [], [q.data]);
  const meta = useMemo(() => {
    const geos = Array.from(new Set(all.map((c) => c.Geography))).sort();
    const years = Array.from(new Set(all.map((c) => c.Year))).sort((a, b) => a - b);
    let mb = 0;
    let ms = 0;
    for (const c of all) {
      if (c.Balance > mb) mb = c.Balance;
      if (c.EstimatedSalary > ms) ms = c.EstimatedSalary;
    }
    return { geos, years, mb, ms };
  }, [all]);

  const rows = useMemo(
    () =>
      all.filter(
        (c) =>
          (filters.geography === 'all' || c.Geography === filters.geography) &&
          (filters.activity === 'all' || (filters.activity === 'active' ? c.IsActiveMember === 1 : c.IsActiveMember !== 1)) &&
          c.NumOfProducts >= filters.prodMin &&
          c.NumOfProducts <= filters.prodMax &&
          c.Balance >= filters.balanceMin &&
          c.EstimatedSalary >= filters.salaryMin,
      ),
    [all, filters],
  );

  const filtersActive = JSON.stringify(filters) !== JSON.stringify(DEFAULT_FILTERS);

  const value: Ctx = {
    dataset: q.data,
    all,
    rows,
    isLoading: q.isLoading,
    isError: q.isError,
    isFetching: q.isFetching,
    dataUpdatedAt: q.dataUpdatedAt,
    refetch: () => void q.refetch(),
    filters,
    setFilters: (f) => setF((p) => ({ ...p, ...f })),
    resetFilters: () => setF(DEFAULT_FILTERS),
    filtersActive,
    geographies: meta.geos,
    years: meta.years,
    maxBalance: meta.mb,
    maxSalary: meta.ms,
    premium,
    setPremium,
    salaryHigh,
    setSalaryHigh,
    isDark,
    toggleDark: () => setDark((d) => !d),
  };
  return <AnalysisContext.Provider value={value}>{children}</AnalysisContext.Provider>;
}

export function useAnalysis() {
  const c = useContext(AnalysisContext);
  if (!c) throw new Error('useAnalysis outside provider');
  return c;
}

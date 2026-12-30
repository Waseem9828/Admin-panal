import React, { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Download } from 'lucide-react';
import { apiRequest } from '../services/api';
import type { FinancialReportRow } from '../types/admin';
import { exportToCsv, formatCurrency, formatCurrencyCompact } from '../utils/format';

export function ReportsView({ onNotify }: { onNotify: (msg: string, type?: 'success' | 'error') => void }) {
  const [granularity, setGranularity] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [rows, setRows] = useState<FinancialReportRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const res = await apiRequest<{ rows: FinancialReportRow[] }>(
          `/api/admin/reports?granularity=${granularity}`
        );
        setRows(res.rows);
      } catch (err) {
        onNotify(err instanceof Error ? err.message : 'Failed to load financial reports', 'error');
      } finally {
        setLoading(false);
      }
    })();
  }, [granularity]);

  const totals = rows.reduce(
    (acc, r) => ({
      collection: acc.collection + r.collection,
      payout: acc.payout + r.payout,
      commissionRevenue: acc.commissionRevenue + r.commissionRevenue,
      entryVolume: acc.entryVolume + r.entryVolume,
    }),
    { collection: 0, payout: 0, commissionRevenue: 0, entryVolume: 0 }
  );

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Financial Reports
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Platform revenue reflects realized match commissions only — never player deposit inflow.
          </p>
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="flex-1 sm:flex-initial grid grid-cols-3 sm:flex items-center p-0.5 rounded-lg bg-slate-200/70 dark:bg-slate-800">
            {(['daily', 'weekly', 'monthly'] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGranularity(g)}
                className={`min-h-[36px] px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-md capitalize cursor-pointer whitespace-nowrap ${
                  granularity === g
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() =>
              exportToCsv(
                `ludo-financial-report-${granularity}.csv`,
                ['Period', 'Total Collection', 'Total Payout', 'Match Entry Volume', 'Platform Revenue', 'Rewards Issued', 'Bonuses Issued', 'Net Cash Flow'],
                rows.map((r) => [r.period, r.collection, r.payout, r.entryVolume, r.commissionRevenue, r.rewardsIssued, r.bonusesIssued, r.netFlow])
              )
            }
            aria-label="Export CSV"
            className="min-h-[40px] min-w-[40px] sm:min-w-0 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Export CSV</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-slate-200 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="p-3 sm:p-4 bg-white dark:bg-slate-900">
          <div className="text-[11px] sm:text-xs text-slate-500">Collection ({granularity})</div>
          <div className="mt-1 font-mono tabular-nums text-[15px] sm:text-xl font-semibold truncate">{formatCurrency(totals.collection)}</div>
        </div>
        <div className="p-3 sm:p-4 bg-white dark:bg-slate-900">
          <div className="text-[11px] sm:text-xs text-slate-500">Payout ({granularity})</div>
          <div className="mt-1 font-mono tabular-nums text-[15px] sm:text-xl font-semibold truncate">{formatCurrency(totals.payout)}</div>
        </div>
        <div className="p-3 sm:p-4 bg-white dark:bg-slate-900">
          <div className="text-[11px] sm:text-xs text-slate-500">Entry Volume</div>
          <div className="mt-1 font-mono tabular-nums text-[15px] sm:text-xl font-semibold truncate">{formatCurrency(totals.entryVolume)}</div>
        </div>
        <div className="p-3 sm:p-4 bg-white dark:bg-slate-900">
          <div className="text-[11px] sm:text-xs text-slate-500">Platform Revenue</div>
          <div className="mt-1 font-mono tabular-nums text-[15px] sm:text-xl font-semibold text-teal-700 dark:text-teal-400 truncate">
            {formatCurrency(totals.commissionRevenue)}
          </div>
        </div>
      </div>

      <div className="p-4 sm:p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <h2 className="text-sm font-semibold mb-4">Collection vs Payout vs Commission Revenue</h2>
        <div className="h-56 sm:h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={[...rows].reverse()} barGap={4}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" vertical={false} />
              <XAxis dataKey="period" tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} />
              <YAxis tickFormatter={(v) => formatCurrencyCompact(v)} tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} width={48} />
              <Tooltip
                formatter={(v) => formatCurrency(Number(v))}
                contentStyle={{ backgroundColor: '#0F172A', border: '1px solid #1E293B', borderRadius: 8, color: '#F8FAFC', fontSize: 12 }}
              />
              <Bar dataKey="collection" name="Collection" fill="#0F766E" radius={[4, 4, 0, 0]} />
              <Bar dataKey="payout" name="Payout" fill="#94A3B8" radius={[4, 4, 0, 0]} />
              <Bar dataKey="commissionRevenue" name="Commission Revenue" fill="#D97706" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Mobile Cards */}
      <div className="md:hidden space-y-2.5">
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-500 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            Loading reports...
          </div>
        ) : (
          rows.map((r) => (
            <div key={r.period} className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">{r.period}</span>
                <span className="font-mono tabular-nums font-semibold text-teal-700 dark:text-teal-400">
                  Rev: {formatCurrency(r.commissionRevenue)}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="flex justify-between"><span className="text-slate-500">Collection</span><span className="font-mono">{formatCurrencyCompact(r.collection)}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Payout</span><span className="font-mono">{formatCurrencyCompact(r.payout)}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Volume</span><span className="font-mono">{formatCurrencyCompact(r.entryVolume)}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Net Flow</span><span className="font-mono font-medium">{formatCurrencyCompact(r.netFlow)}</span></div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-left text-slate-500">
                <th className="px-4 py-3 font-medium">Period</th>
                <th className="px-4 py-3 font-medium text-right">Collection</th>
                <th className="px-4 py-3 font-medium text-right">Payout</th>
                <th className="px-4 py-3 font-medium text-right">Entry Volume</th>
                <th className="px-4 py-3 font-medium text-right">Commission Revenue</th>
                <th className="px-4 py-3 font-medium text-right">Rewards / Bonuses</th>
                <th className="px-4 py-3 font-medium text-right">Net Flow</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-500">Loading reports...</td></tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.period} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-mono font-medium text-slate-900 dark:text-slate-100">{r.period}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">{formatCurrency(r.collection)}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">{formatCurrency(r.payout)}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">{formatCurrency(r.entryVolume)}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold text-teal-700 dark:text-teal-400">{formatCurrency(r.commissionRevenue)}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-500">{formatCurrency(r.rewardsIssued + r.bonusesIssued)}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums font-medium">{formatCurrency(r.netFlow)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

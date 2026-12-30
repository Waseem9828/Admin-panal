import React, { useEffect, useState } from 'react';
import { Download, Search } from 'lucide-react';
import { apiRequest } from '../services/api';
import type { LedgerTransaction } from '../types/admin';
import { exportToCsv, formatCurrency, formatDateTime } from '../utils/format';
import { StatusText } from './StatusText';

export function TransactionsView({ onNotify }: { onNotify: (msg: string, type?: 'success' | 'error') => void }) {
  const [txns, setTxns] = useState<LedgerTransaction[]>([]);
  const [type, setType] = useState('all');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await apiRequest<{ transactions: LedgerTransaction[] }>(
          `/api/admin/transactions?type=${encodeURIComponent(type)}&q=${encodeURIComponent(query)}`
        );
        setTxns(res.transactions);
      } catch (err) {
        onNotify(err instanceof Error ? err.message : 'Failed to load transactions', 'error');
      } finally {
        setLoading(false);
      }
    }, 150);
    return () => clearTimeout(timer);
  }, [type, query]);

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Transactions Ledger
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Immutable record of deposits, withdrawals, match settlements, rewards, bonuses, refunds, and admin adjustments.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            exportToCsv(
              'ludo-transactions.csv',
              ['Txn ID', 'Player', 'Type', 'Bucket', 'Direction', 'Amount', 'Before', 'After', 'Reference', 'Timestamp'],
              txns.map((t) => [t.id, t.userName, t.type, t.walletBucket, t.direction, t.amount, t.balanceBefore, t.balanceAfter, t.referenceId, t.timestamp])
            )
          }
          className="self-start sm:self-auto min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5" />
          Export CSV
        </button>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-3">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search txn ID, player, reference, or note"
            className="w-full min-h-[42px] pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          />
        </div>
        <select
          value={type}
          onChange={(e) => setType(e.target.value)}
          className="min-h-[42px] px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
        >
          <option value="all">All transaction types</option>
          <option value="deposit">Deposits</option>
          <option value="withdrawal">Withdrawals</option>
          <option value="match_entry">Match Entry Fees</option>
          <option value="match_winning">Match Winnings</option>
          <option value="reward">Rewards</option>
          <option value="bonus">Bonuses</option>
          <option value="refund">Refunds</option>
          <option value="admin_credit">Admin Credits</option>
          <option value="admin_debit">Admin Debits</option>
        </select>
      </div>

      {/* Mobile Ledger Cards */}
      <div className="md:hidden space-y-2.5">
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-500 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            Loading ledger...
          </div>
        ) : txns.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            No transactions match your filter.
          </div>
        ) : (
          txns.map((t) => (
            <div key={t.id} className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-semibold text-slate-900 dark:text-slate-100 truncate">{t.userName}</div>
                  <div className="mt-0.5 capitalize text-[11px] text-slate-500">
                    {t.type.replace(/_/g, ' ')} · {t.walletBucket}
                  </div>
                </div>
                <div className={`text-right font-mono tabular-nums font-semibold shrink-0 ${t.direction === 'credit' ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'}`}>
                  {t.direction === 'credit' ? '+' : '−'}{formatCurrency(t.amount)}
                </div>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug">{t.description}</p>
              <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 text-[10px] font-mono text-slate-400">
                <span>{t.id} · {t.referenceId}</span>
                <StatusText status={t.status} />
              </div>
              <div className="flex items-center justify-between text-[10px] font-mono text-slate-500">
                <span>{formatCurrency(t.balanceBefore)} → {formatCurrency(t.balanceAfter)}</span>
                <span>{formatDateTime(t.timestamp)}</span>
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
                <th className="px-4 py-3 font-medium">Txn ID · Ref</th>
                <th className="px-4 py-3 font-medium">Player</th>
                <th className="px-4 py-3 font-medium">Type · Bucket</th>
                <th className="px-4 py-3 font-medium">Description</th>
                <th className="px-4 py-3 font-medium text-right">Amount</th>
                <th className="px-4 py-3 font-medium text-right">Before → After</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium text-right">UTC Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr><td colSpan={8} className="px-4 py-10 text-center text-slate-500">Loading ledger...</td></tr>
              ) : txns.length === 0 ? (
                <tr><td colSpan={8} className="px-4 py-10 text-center text-slate-500">No transactions match your filter.</td></tr>
              ) : (
                txns.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="font-mono font-medium text-slate-900 dark:text-slate-100">{t.id}</div>
                      <div className="font-mono text-[11px] text-slate-500">{t.referenceId}</div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="font-medium text-slate-900 dark:text-slate-100">{t.userName}</div>
                      <div className="font-mono text-[11px] text-slate-500">{t.userId}</div>
                    </td>
                    <td className="px-4 py-3 capitalize whitespace-nowrap text-slate-700 dark:text-slate-300">
                      {t.type.replace(/_/g, ' ')} · {t.walletBucket}
                    </td>
                    <td className="px-4 py-3 max-w-[240px] truncate text-slate-600 dark:text-slate-400">
                      {t.description}
                    </td>
                    <td className={`px-4 py-3 text-right font-mono tabular-nums font-semibold whitespace-nowrap ${t.direction === 'credit' ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'}`}>
                      {t.direction === 'credit' ? '+' : '−'}{formatCurrency(t.amount)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-[11px] text-slate-500 whitespace-nowrap">
                      {formatCurrency(t.balanceBefore)} → {formatCurrency(t.balanceAfter)}
                    </td>
                    <td className="px-4 py-3"><StatusText status={t.status} /></td>
                    <td className="px-4 py-3 text-right font-mono text-[11px] text-slate-500 whitespace-nowrap">{formatDateTime(t.timestamp)}</td>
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

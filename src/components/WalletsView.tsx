import React, { useEffect, useState } from 'react';
import { apiRequest } from '../services/api';
import type { AdminRole, FinancialAuditLog, WalletBucket } from '../types/admin';
import { canPerform, formatCurrency, formatDateTime } from '../utils/format';
import { Dialog } from './Dialog';
import { StatusText } from './StatusText';

interface WalletRow {
  userId: string;
  userName: string;
  mobile: string;
  status: string;
  deposit: number;
  reward: number;
  bonus: number;
  winning: number;
  totalBalance: number;
  withdrawableBalance: number;
}

interface WalletsViewProps {
  role: AdminRole;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function WalletsView({ role, onNotify }: WalletsViewProps) {
  const [wallets, setWallets] = useState<WalletRow[]>([]);
  const [auditLogs, setAuditLogs] = useState<FinancialAuditLog[]>([]);
  const [tab, setTab] = useState<'balances' | 'audit'>('balances');
  const [loading, setLoading] = useState(true);

  const [adjustModal, setAdjustModal] = useState<{
    row: WalletRow;
    direction: 'credit' | 'debit';
  } | null>(null);
  const [bucket, setBucket] = useState<WalletBucket>('bonus');
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [idemKey, setIdemKey] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const canWrite = canPerform(role, 'wallets:write');

  async function load() {
    setLoading(true);
    try {
      const res = await apiRequest<{ wallets: WalletRow[]; auditLogs: FinancialAuditLog[] }>(
        '/api/admin/wallets'
      );
      setWallets(res.wallets);
      setAuditLogs(res.auditLogs);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to load wallets', 'error');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function openAdjust(row: WalletRow, direction: 'credit' | 'debit') {
    setBucket(direction === 'credit' ? 'bonus' : 'deposit');
    setAmount('');
    setReason('');
    setIdemKey(`IDEM-${Date.now().toString(36).toUpperCase()}`);
    setAdjustModal({ row, direction });
  }

  async function handleAdjust(e: React.FormEvent) {
    e.preventDefault();
    if (!adjustModal) return;
    const numeric = Number(amount);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      onNotify('Enter a valid amount greater than zero.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const endpoint =
        adjustModal.direction === 'credit'
          ? `/api/admin/wallets/${adjustModal.row.userId}/credit`
          : `/api/admin/wallets/${adjustModal.row.userId}/debit`;
      await apiRequest(endpoint, {
        method: 'POST',
        idempotencyKey: idemKey,
        body: JSON.stringify({ bucket, amount: numeric, reason, idempotencyKey: idemKey }),
      });
      onNotify(
        `Applied ${adjustModal.direction} of ${formatCurrency(numeric)} to ${adjustModal.row.userName} (${bucket} wallet).`
      );
      setAdjustModal(null);
      await load();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Adjustment failed', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  const totals = wallets.reduce(
    (acc, w) => ({
      deposit: acc.deposit + w.deposit,
      reward: acc.reward + w.reward,
      bonus: acc.bonus + w.bonus,
      winning: acc.winning + w.winning,
      total: acc.total + w.totalBalance,
    }),
    { deposit: 0, reward: 0, bonus: 0, winning: 0, total: 0 }
  );

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Wallet Management
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Four-bucket ledger separation. Deposit, Reward, and Bonus are gameplay-only; Winning is withdrawable.
          </p>
        </div>
        <div className="flex items-center p-0.5 rounded-lg bg-slate-200/70 dark:bg-slate-800 self-start overflow-x-auto no-scrollbar max-w-full">
          <button
            type="button"
            onClick={() => setTab('balances')}
            className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer whitespace-nowrap shrink-0 ${
              tab === 'balances'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Player wallets
          </button>
          <button
            type="button"
            onClick={() => setTab('audit')}
            className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer whitespace-nowrap shrink-0 ${
              tab === 'audit'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Audit logs ({auditLogs.length})
          </button>
        </div>
      </div>

      {/* Wallet Bucket Rule Matrix */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-slate-200 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        {[
          { name: 'Deposit', amount: totals.deposit, rule: 'Play: Yes · Withdraw: No' },
          { name: 'Reward', amount: totals.reward, rule: 'Play: Yes · Withdraw: No' },
          { name: 'Bonus', amount: totals.bonus, rule: 'Play: Yes · Withdraw: No' },
          { name: 'Winning', amount: totals.winning, rule: 'Records · Withdraw: Yes' },
        ].map((b) => (
          <div key={b.name} className="p-3 sm:p-4 bg-white dark:bg-slate-900">
            <div className="text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400">{b.name} Bucket</div>
            <div className="mt-1 font-mono tabular-nums text-[15px] sm:text-lg font-semibold text-slate-900 dark:text-slate-100 truncate">
              {formatCurrency(b.amount)}
            </div>
            <div className="mt-0.5 text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400">{b.rule}</div>
          </div>
        ))}
      </div>

      {tab === 'balances' ? (
        <>
          {/* Mobile Cards */}
          <div className="md:hidden space-y-3">
            {loading ? (
              <div className="p-8 text-center text-xs text-slate-500 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                Loading wallets...
              </div>
            ) : (
              wallets.map((w) => (
                <div key={w.userId} className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">{w.userName}</div>
                      <div className="font-mono text-[11px] text-slate-500">{w.userId}</div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono tabular-nums text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {formatCurrency(w.totalBalance)}
                      </div>
                      <StatusText status={w.status} />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Deposit</span>
                      <span className="font-mono tabular-nums">{formatCurrency(w.deposit)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Reward</span>
                      <span className="font-mono tabular-nums">{formatCurrency(w.reward)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Bonus</span>
                      <span className="font-mono tabular-nums">{formatCurrency(w.bonus)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Winning</span>
                      <span className="font-mono tabular-nums font-semibold text-teal-700 dark:text-teal-400">{formatCurrency(w.winning)}</span>
                    </div>
                  </div>
                  {canWrite && (
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => openAdjust(w, 'credit')}
                        className="flex-1 min-h-[40px] px-3 text-xs font-semibold rounded-lg bg-teal-700 hover:bg-teal-800 text-white cursor-pointer"
                      >
                        Credit
                      </button>
                      <button
                        type="button"
                        onClick={() => openAdjust(w, 'debit')}
                        className="flex-1 min-h-[40px] px-3 text-xs font-medium rounded-lg border border-red-200 dark:border-red-900/60 text-red-700 dark:text-red-400 cursor-pointer"
                      >
                        Debit
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-left text-slate-500 dark:text-slate-400">
                    <th className="px-4 py-3 font-medium">Player</th>
                    <th className="px-4 py-3 font-medium text-right">Deposit</th>
                    <th className="px-4 py-3 font-medium text-right">Reward</th>
                    <th className="px-4 py-3 font-medium text-right">Bonus</th>
                    <th className="px-4 py-3 font-medium text-right">Winning</th>
                    <th className="px-4 py-3 font-medium text-right">Total</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium text-right">Manual Adjustment</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {loading ? (
                    <tr><td colSpan={8} className="px-4 py-10 text-center text-slate-500">Loading wallets...</td></tr>
                  ) : (
                    wallets.map((w) => (
                      <tr key={w.userId} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                        <td className="px-4 py-3">
                          <div className="font-medium text-slate-900 dark:text-slate-100">{w.userName}</div>
                          <div className="font-mono text-[11px] text-slate-500">{w.userId}</div>
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">{formatCurrency(w.deposit)}</td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">{formatCurrency(w.reward)}</td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">{formatCurrency(w.bonus)}</td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold text-teal-700 dark:text-teal-400">{formatCurrency(w.winning)}</td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">{formatCurrency(w.totalBalance)}</td>
                        <td className="px-4 py-3"><StatusText status={w.status} /></td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          {canWrite ? (
                            <div className="inline-flex items-center gap-2.5">
                              <button
                                type="button"
                                onClick={() => openAdjust(w, 'credit')}
                                className="text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                              >
                                Credit
                              </button>
                              <button
                                type="button"
                                onClick={() => openAdjust(w, 'debit')}
                                className="text-xs font-medium text-red-700 dark:text-red-400 hover:underline cursor-pointer"
                              >
                                Debit
                              </button>
                            </div>
                          ) : (
                            <span className="text-[11px] text-slate-400">Read-only</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        <>
          {/* Mobile Audit Cards */}
          <div className="md:hidden space-y-3">
            {auditLogs.map((log) => (
              <div key={log.id} className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-semibold text-slate-900 dark:text-slate-100">{log.userName}</div>
                    <div className="capitalize text-[11px] text-slate-500">{log.walletBucket} · {log.actionType.replace(/_/g, ' ')}</div>
                  </div>
                  <div className="text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                    {formatCurrency(log.amount)}
                  </div>
                </div>
                <div className="font-mono text-[11px] text-slate-600 dark:text-slate-400">
                  {formatCurrency(log.balanceBefore)} → {formatCurrency(log.balanceAfter)}
                </div>
                <div className="text-[11px] text-slate-500 pt-1.5 border-t border-slate-100 dark:border-slate-800">
                  <div>{log.reason}</div>
                  <div className="mt-1 font-mono text-[10px] text-slate-400">
                    {log.adminName} · {formatDateTime(log.timestamp)}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Audit Table */}
          <div className="hidden md:block rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-left text-slate-500 dark:text-slate-400">
                    <th className="px-4 py-3 font-medium">Audit ID</th>
                    <th className="px-4 py-3 font-medium">Player</th>
                    <th className="px-4 py-3 font-medium">Bucket · Action</th>
                    <th className="px-4 py-3 font-medium text-right">Amount</th>
                    <th className="px-4 py-3 font-medium text-right">Before → After</th>
                    <th className="px-4 py-3 font-medium">Admin · Reason</th>
                    <th className="px-4 py-3 font-medium text-right">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3">
                        <div className="font-mono text-slate-900 dark:text-slate-100">{log.id}</div>
                        <div className="font-mono text-[10px] text-slate-400">{log.idempotencyKey}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-900 dark:text-slate-100">{log.userName}</div>
                        <div className="font-mono text-[11px] text-slate-500">{log.userId}</div>
                      </td>
                      <td className="px-4 py-3 capitalize text-slate-600 dark:text-slate-300">
                        {log.walletBucket} · {log.actionType.replace(/_/g, ' ')}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
                        {formatCurrency(log.amount)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-[11px] text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        {formatCurrency(log.balanceBefore)} → {formatCurrency(log.balanceAfter)}
                      </td>
                      <td className="px-4 py-3 max-w-[260px]">
                        <div className="text-slate-900 dark:text-slate-100">{log.adminName}</div>
                        <div className="text-[11px] text-slate-500 truncate">{log.reason}</div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-[11px] text-slate-500 whitespace-nowrap">
                        {formatDateTime(log.timestamp)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Manual Credit / Debit Dialog */}
      <Dialog
        open={Boolean(adjustModal)}
        onClose={() => setAdjustModal(null)}
        title={`Manual Wallet ${adjustModal?.direction === 'credit' ? 'Credit' : 'Debit'}`}
        subtitle={
          adjustModal
            ? `${adjustModal.row.userName} (${adjustModal.row.userId}) · Atomic balance update with immutable audit log.`
            : ''
        }
        size="sm"
      >
        <form onSubmit={handleAdjust} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Target wallet bucket
            </label>
            <select
              value={bucket}
              onChange={(e) => setBucket(e.target.value as WalletBucket)}
              className="w-full min-h-[42px] px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
            >
              <option value="deposit">Deposit (Current: {formatCurrency(adjustModal?.row.deposit || 0)})</option>
              <option value="reward">Reward (Current: {formatCurrency(adjustModal?.row.reward || 0)})</option>
              <option value="bonus">Bonus (Current: {formatCurrency(adjustModal?.row.bonus || 0)})</option>
              <option value="winning">Winning (Current: {formatCurrency(adjustModal?.row.winning || 0)})</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Amount (INR)
            </label>
            <input
              type="number"
              step="0.01"
              min="1"
              max="100000"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="e.g. 250.00"
              className="w-full min-h-[42px] px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Idempotency key
            </label>
            <input
              required
              value={idemKey}
              onChange={(e) => setIdemKey(e.target.value)}
              className="w-full min-h-[42px] px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Reason / remarks (mandatory)
            </label>
            <textarea
              required
              minLength={5}
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Explain the adjustment clearly for reconciliation..."
              className="w-full px-3 py-2.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
          </div>
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAdjustModal(null)}
              className="min-h-[42px] px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className={`min-h-[42px] px-4 py-2 text-xs font-semibold rounded-lg text-white cursor-pointer disabled:opacity-60 ${
                adjustModal?.direction === 'credit'
                  ? 'bg-teal-700 hover:bg-teal-800'
                  : 'bg-red-600 hover:bg-red-700'
              }`}
            >
              {submitting ? 'Applying...' : `Confirm ${adjustModal?.direction}`}
            </button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}

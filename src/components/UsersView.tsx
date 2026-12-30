import React, { useEffect, useState } from 'react';
import { MinusCircle, Phone, PlusCircle, Search, UserCheck, UserX } from 'lucide-react';
import { apiRequest } from '../services/api';
import type { AdminRole, DepositRequest, LedgerTransaction, LudoMatch, PlayerUser, WalletBucket, WithdrawalRequest } from '../types/admin';
import { canPerform, formatCurrency, formatDateTime } from '../utils/format';
import type { Lang } from '../utils/i18n';
import { Dialog } from './Dialog';
import { PaginationBar } from './PaginationBar';
import { StatusText } from './StatusText';

const PAGE_SIZE = 20;

interface UsersViewProps {
  role: AdminRole;
  lang: Lang;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function UsersView({ role, lang, onNotify }: UsersViewProps) {
  const [users, setUsers] = useState<PlayerUser[]>([]);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const [selected, setSelected] = useState<{
    user: PlayerUser;
    deposits: DepositRequest[];
    withdrawals: WithdrawalRequest[];
    transactions: LedgerTransaction[];
    matches: LudoMatch[];
  } | null>(null);

  const [actionModal, setActionModal] = useState<{
    mode: 'block' | 'unblock';
    user: PlayerUser;
  } | null>(null);
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Add Money / Penalty modal state
  const [walletModal, setWalletModal] = useState<{
    mode: 'add_wallet' | 'penalty';
    user: PlayerUser;
  } | null>(null);
  const [walletBucket, setWalletBucket] = useState<WalletBucket>('deposit');
  const [walletAmount, setWalletAmount] = useState('');
  const [walletReason, setWalletReason] = useState('');
  const [walletIdemKey, setWalletIdemKey] = useState('');
  const [walletBusy, setWalletBusy] = useState(false);

  const canWrite = canPerform(role, 'users:write');
  const canAdjustWallet = canPerform(role, 'wallets:write');

  async function fetchUsers(q = query, st = statusFilter, targetPage = page) {
    setLoading(true);
    try {
      const res = await apiRequest<{
        users: PlayerUser[];
        total?: number;
        page?: number;
        totalPages?: number;
      }>(
        `/api/admin/users?q=${encodeURIComponent(q)}&status=${encodeURIComponent(st)}&page=${targetPage}&limit=${PAGE_SIZE}`
      );
      setUsers(res.users);
      setTotal(res.total ?? res.users.length);
      setPage(res.page ?? targetPage);
      setTotalPages(res.totalPages ?? 1);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to load players', 'error');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => fetchUsers(query, statusFilter, page), 150);
    return () => clearTimeout(timer);
  }, [query, statusFilter, page]);

  async function openProfile(userId: string) {
    try {
      const detail = await apiRequest<{
        user: PlayerUser;
        deposits: DepositRequest[];
        withdrawals: WithdrawalRequest[];
        transactions: LedgerTransaction[];
        matches: LudoMatch[];
      }>(`/api/admin/users/${userId}`);
      setSelected(detail);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not open profile', 'error');
    }
  }

  function openWalletModal(mode: 'add_wallet' | 'penalty', user: PlayerUser) {
    setWalletBucket(mode === 'penalty' ? 'winning' : 'deposit');
    setWalletAmount('');
    setWalletReason(
      mode === 'penalty'
        ? lang === 'hi'
          ? 'पेनल्टी कटौती'
          : 'Penalty charge'
        : lang === 'hi'
          ? 'एडमिन द्वारा पैसे जोड़े गए'
          : 'Added by admin'
    );
    setWalletIdemKey(`${mode === 'penalty' ? 'PEN' : 'ADD'}-${Date.now().toString(36).toUpperCase()}`);
    setWalletModal({ mode, user });
  }

  async function submitWalletAdjustment(e: React.FormEvent) {
    e.preventDefault();
    if (!walletModal) return;
    const numeric = Number(walletAmount);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      onNotify(lang === 'hi' ? 'सही रकम डालें' : 'Enter a valid amount', 'error');
      return;
    }
    setWalletBusy(true);
    try {
      const isPenalty = walletModal.mode === 'penalty';
      const endpoint = isPenalty
        ? `/api/admin/wallets/${walletModal.user.id}/debit`
        : `/api/admin/wallets/${walletModal.user.id}/credit`;
      await apiRequest(endpoint, {
        method: 'POST',
        idempotencyKey: walletIdemKey,
        body: JSON.stringify({
          bucket: walletBucket,
          amount: numeric,
          reason: walletReason.trim(),
          idempotencyKey: walletIdemKey,
          isPenalty,
        }),
      });
      onNotify(
        isPenalty
          ? lang === 'hi'
            ? `${walletModal.user.name} से ${formatCurrency(numeric)} पेनल्टी काट ली गई`
            : `Penalty of ${formatCurrency(numeric)} deducted from ${walletModal.user.name}.`
          : lang === 'hi'
            ? `${walletModal.user.name} के वॉलेट में ${formatCurrency(numeric)} जुड़ गए`
            : `Added ${formatCurrency(numeric)} to ${walletModal.user.name}.`
      );
      setWalletModal(null);
      await fetchUsers();
      if (selected?.user.id === walletModal.user.id) {
        await openProfile(walletModal.user.id);
      }
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Update failed', 'error');
    } finally {
      setWalletBusy(false);
    }
  }

  async function submitBlockAction(e: React.FormEvent) {
    e.preventDefault();
    if (!actionModal) return;
    setSubmitting(true);
    try {
      const { mode, user } = actionModal;
      if (mode === 'unblock') {
        await apiRequest(`/api/admin/users/${user.id}/unblock`, {
          method: 'POST',
          body: JSON.stringify({ reason }),
        });
        onNotify(lang === 'hi' ? `${user.name} चालू हो गया` : `${user.name} is now active.`);
      } else {
        await apiRequest(`/api/admin/users/${user.id}/block`, {
          method: 'POST',
          body: JSON.stringify({ reason, mode: 'blocked' }),
        });
        onNotify(lang === 'hi' ? `${user.name} ब्लॉक हो गया` : `${user.name} is blocked.`);
      }
      setActionModal(null);
      await fetchUsers();
      if (selected?.user.id === user.id) await openProfile(user.id);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Action failed', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  const tabs: { id: string; en: string; hi: string }[] = [
    { id: 'all', en: 'All', hi: 'सभी' },
    { id: 'active', en: 'Active', hi: 'चालू' },
    { id: 'blocked', en: 'Blocked', hi: 'ब्लॉक' },
  ];

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* Compact Search & Filter */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder={lang === 'hi' ? 'नाम या मोबाइल से खोजें...' : 'Search name or phone...'}
            className="w-full min-h-[42px] pl-10 pr-3 text-sm font-medium rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
          />
        </div>
        <div className="grid grid-cols-3 sm:flex items-center gap-1 p-1 rounded-xl bg-slate-200/80 dark:bg-slate-800 shrink-0">
          {tabs.map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => {
                setStatusFilter(st.id);
                setPage(1);
              }}
              className={`min-h-[36px] px-3 text-xs sm:text-sm font-bold rounded-lg cursor-pointer whitespace-nowrap transition-colors ${
                statusFilter === st.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {lang === 'hi' ? st.hi : st.en}
            </button>
          ))}
        </div>
      </div>

      {/* Compact 20-per-page Hairline List */}
      {loading ? (
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-[68px] animate-pulse" />
          ))}
        </div>
      ) : users.length === 0 ? (
        <div className="p-8 text-center rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <p className="text-base font-bold text-slate-700 dark:text-slate-300">
            {lang === 'hi' ? 'कोई खिलाड़ी नहीं मिला' : 'No players found'}
          </p>
        </div>
      ) : (
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
          {users.map((u, idx) => {
            const totalBal = u.wallet.deposit + u.wallet.reward + u.wallet.bonus + u.wallet.winning;
            const rowNum = (page - 1) * PAGE_SIZE + idx + 1;
            return (
              <div
                key={u.id}
                className="px-3 py-2.5 sm:px-4 sm:py-3 flex flex-col gap-2 hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
              >
                {/* Line 1: Index + Name + Phone on left | Total & Winning ₹ on right */}
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0 flex items-center gap-2">
                    <span className="text-xs font-extrabold tabular-nums text-slate-400 w-5 shrink-0">
                      {rowNum}.
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-sm sm:text-[15px] font-extrabold text-slate-900 dark:text-slate-100 truncate">
                          {u.name}
                        </span>
                        <span className={`text-[11px] font-bold shrink-0 ${u.status === 'active' ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'}`}>
                          · {u.status === 'active' ? (lang === 'hi' ? 'चालू' : 'On') : (lang === 'hi' ? 'ब्लॉक' : 'Block')}
                        </span>
                      </div>
                      <a
                        href={`tel:${u.mobile}`}
                        className="inline-flex items-center gap-1 text-xs font-mono font-bold text-teal-700 dark:text-teal-400 hover:underline"
                      >
                        <Phone className="w-3 h-3" />
                        <span>{u.mobile}</span>
                      </a>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-sm sm:text-base font-extrabold tabular-nums text-slate-900 dark:text-slate-100 leading-tight">
                      {formatCurrency(totalBal)}
                    </div>
                    <div className="text-[11px] font-bold tabular-nums text-teal-700 dark:text-teal-400 leading-tight">
                      {lang === 'hi' ? 'जीत' : 'Win'} {formatCurrency(u.wallet.winning)}
                    </div>
                  </div>
                </div>

                {/* Line 2: Compact Inline Actions */}
                <div className="flex items-center gap-1.5 pl-7">
                  {canAdjustWallet && (
                    <>
                      <button
                        type="button"
                        onClick={() => openWalletModal('add_wallet', u)}
                        className="flex-1 min-h-[36px] inline-flex items-center justify-center gap-1 px-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                      >
                        <PlusCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{lang === 'hi' ? 'जोड़ें' : 'Add'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openWalletModal('penalty', u)}
                        className="flex-1 min-h-[36px] inline-flex items-center justify-center gap-1 px-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                      >
                        <MinusCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{lang === 'hi' ? 'पेनल्टी' : 'Penalty'}</span>
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => openProfile(u.id)}
                    className="min-h-[36px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-slate-100 cursor-pointer whitespace-nowrap"
                  >
                    {lang === 'hi' ? 'विवरण' : 'Info'}
                  </button>
                  {canWrite && u.status === 'active' && (
                    <button
                      type="button"
                      onClick={() => {
                        setReason('');
                        setActionModal({ mode: 'block', user: u });
                      }}
                      aria-label={lang === 'hi' ? 'ब्लॉक करें' : 'Block player'}
                      className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg border border-red-300 dark:border-red-800 text-red-700 dark:text-red-400 cursor-pointer shrink-0"
                    >
                      <UserX className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {canWrite && u.status !== 'active' && (
                    <button
                      type="button"
                      onClick={() => {
                        setReason('');
                        setActionModal({ mode: 'unblock', user: u });
                      }}
                      aria-label={lang === 'hi' ? 'चालू करें' : 'Unblock player'}
                      className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg border border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 cursor-pointer shrink-0"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <PaginationBar
        page={page}
        limit={PAGE_SIZE}
        total={total}
        totalPages={totalPages}
        lang={lang}
        loading={loading}
        onPageChange={(next) => {
          setPage(next);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      {/* Player Details Modal */}
      <Dialog
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.user.name || ''}
        subtitle={selected ? selected.user.mobile : ''}
        size="lg"
      >
        {selected && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3">
              {(
                [
                  { key: 'deposit', en: 'Deposit Wallet', hi: 'जमा वॉलेट' },
                  { key: 'winning', en: 'Winning Wallet', hi: 'जीता हुआ वॉलेट' },
                  { key: 'bonus', en: 'Bonus Wallet', hi: 'बोनस वॉलेट' },
                  { key: 'reward', en: 'Reward Wallet', hi: 'रिवॉर्ड वॉलेट' },
                ] as const
              ).map((b) => (
                <div key={b.key} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                  <div className="text-sm font-semibold text-slate-500 dark:text-slate-400">
                    {lang === 'hi' ? b.hi : b.en}
                  </div>
                  <div className="mt-1 text-2xl font-extrabold tabular-nums text-slate-900 dark:text-slate-100">
                    {formatCurrency(selected.user.wallet[b.key])}
                  </div>
                </div>
              ))}
            </div>

            {canAdjustWallet && (
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => openWalletModal('add_wallet', selected.user)}
                  className="min-h-[50px] inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-[15px] font-bold cursor-pointer"
                >
                  <PlusCircle className="w-5 h-5" />
                  <span>{lang === 'hi' ? 'पैसे जोड़ें' : 'Add Money'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => openWalletModal('penalty', selected.user)}
                  className="min-h-[50px] inline-flex items-center justify-center gap-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-[15px] font-bold cursor-pointer"
                >
                  <MinusCircle className="w-5 h-5" />
                  <span>{lang === 'hi' ? 'पेनल्टी' : 'Penalty'}</span>
                </button>
              </div>
            )}

            <div className="divide-y divide-slate-200 dark:divide-slate-800 border-t border-slate-200 dark:border-slate-800 text-[15px]">
              <div className="py-3 flex justify-between gap-2">
                <span className="text-slate-500 font-semibold">{lang === 'hi' ? 'कुल मैच' : 'Total Matches'}</span>
                <span className="font-bold tabular-nums">{selected.user.totalMatches}</span>
              </div>
              <div className="py-3 flex justify-between gap-2">
                <span className="text-slate-500 font-semibold">{lang === 'hi' ? 'जीत / हार' : 'Wins / Losses'}</span>
                <span className="font-bold tabular-nums">
                  {selected.user.totalWins} / {selected.user.totalLosses}
                </span>
              </div>
              <div className="py-3 flex justify-between gap-2">
                <span className="text-slate-500 font-semibold">UPI ID</span>
                <span className="font-mono font-bold truncate">{selected.user.upiId}</span>
              </div>
            </div>

            {selected.transactions.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
                  {lang === 'hi' ? 'हाल का लेनदेन' : 'Recent History'}
                </h3>
                <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 px-4">
                  {selected.transactions.slice(0, 6).map((t) => (
                    <div key={t.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                          {t.description || t.type.replace(/_/g, ' ')}
                        </div>
                        <div className="text-xs font-medium text-slate-500">{formatDateTime(t.timestamp)}</div>
                      </div>
                      <div
                        className={`text-base font-extrabold tabular-nums whitespace-nowrap ${
                          t.direction === 'credit'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-red-700 dark:text-red-400'
                        }`}
                      >
                        {t.direction === 'credit' ? '+' : '−'}
                        {formatCurrency(t.amount)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Dialog>

      {/* Add Money / Penalty Dialog */}
      <Dialog
        open={Boolean(walletModal)}
        onClose={() => setWalletModal(null)}
        title={
          walletModal?.mode === 'penalty'
            ? lang === 'hi'
              ? 'पेनल्टी काटें'
              : 'Deduct Penalty'
            : lang === 'hi'
              ? 'वॉलेट में पैसे जोड़ें'
              : 'Add Money to Wallet'
        }
        subtitle={walletModal ? walletModal.user.name : ''}
        size="sm"
      >
        {walletModal && (
          <form onSubmit={submitWalletAdjustment} className="space-y-5">
            <div>
              <label className="block text-[15px] font-bold text-slate-800 dark:text-slate-200 mb-1.5">
                {lang === 'hi' ? 'कौन सा वॉलेट' : 'Select Wallet'}
              </label>
              <select
                value={walletBucket}
                onChange={(e) => setWalletBucket(e.target.value as WalletBucket)}
                className="w-full min-h-[48px] px-4 text-base font-bold rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                <option value="deposit">
                  {lang === 'hi' ? 'जमा वॉलेट' : 'Deposit'} — {formatCurrency(walletModal.user.wallet.deposit)}
                </option>
                <option value="winning">
                  {lang === 'hi' ? 'जीता हुआ' : 'Winning'} — {formatCurrency(walletModal.user.wallet.winning)}
                </option>
                <option value="bonus">
                  {lang === 'hi' ? 'बोनस' : 'Bonus'} — {formatCurrency(walletModal.user.wallet.bonus)}
                </option>
                <option value="reward">
                  {lang === 'hi' ? 'रिवॉर्ड' : 'Reward'} — {formatCurrency(walletModal.user.wallet.reward)}
                </option>
              </select>
            </div>

            <div>
              <label className="block text-[15px] font-bold text-slate-800 dark:text-slate-200 mb-1.5">
                {lang === 'hi' ? 'कितने रुपये (₹)' : 'Amount (₹)'}
              </label>
              <input
                type="number"
                step="0.01"
                min="1"
                max="100000"
                required
                value={walletAmount}
                onChange={(e) => setWalletAmount(e.target.value)}
                placeholder="100"
                className="w-full min-h-[54px] px-4 text-2xl font-extrabold tabular-nums rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
            </div>

            <div>
              <label className="block text-[15px] font-bold text-slate-800 dark:text-slate-200 mb-1.5">
                {lang === 'hi' ? 'कारण' : 'Reason'}
              </label>
              <input
                required
                minLength={4}
                value={walletReason}
                onChange={(e) => setWalletReason(e.target.value)}
                className="w-full min-h-[48px] px-4 text-base rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
            </div>

            <div className="flex flex-col-reverse sm:flex-row gap-3">
              <button
                type="button"
                onClick={() => setWalletModal(null)}
                className="min-h-[50px] px-5 rounded-xl border border-slate-300 dark:border-slate-700 text-[15px] font-bold cursor-pointer"
              >
                {lang === 'hi' ? 'रद्द करें' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={walletBusy}
                className={`flex-1 min-h-[50px] px-5 rounded-xl text-white text-base font-bold cursor-pointer disabled:opacity-60 ${
                  walletModal.mode === 'penalty'
                    ? 'bg-amber-600 hover:bg-amber-700'
                    : 'bg-emerald-700 hover:bg-emerald-800'
                }`}
              >
                {walletBusy
                  ? lang === 'hi'
                    ? 'हो रहा है...'
                    : 'Saving...'
                  : walletModal.mode === 'penalty'
                    ? lang === 'hi'
                      ? 'पेनल्टी काटें'
                      : 'Cut Penalty'
                    : lang === 'hi'
                      ? 'पैसे जोड़ें'
                      : 'Add Money'}
              </button>
            </div>
          </form>
        )}
      </Dialog>

      {/* Block / Unblock Dialog */}
      <Dialog
        open={Boolean(actionModal)}
        onClose={() => setActionModal(null)}
        title={
          actionModal?.mode === 'unblock'
            ? lang === 'hi'
              ? 'खिलाड़ी चालू करें'
              : 'Unblock Player'
            : lang === 'hi'
              ? 'खिलाड़ी ब्लॉक करें'
              : 'Block Player'
        }
        subtitle={actionModal ? actionModal.user.name : ''}
        size="sm"
      >
        <form onSubmit={submitBlockAction} className="space-y-4">
          <label className="block text-[15px] font-bold text-slate-800 dark:text-slate-200">
            {lang === 'hi' ? 'कारण लिखें' : 'Reason'}
          </label>
          <textarea
            required
            minLength={4}
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={lang === 'hi' ? 'जैसे: नियम तोड़ना' : 'e.g. Rule violation'}
            className="w-full px-4 py-3 text-base rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
          />
          <div className="flex flex-col-reverse sm:flex-row gap-3">
            <button
              type="button"
              onClick={() => setActionModal(null)}
              className="min-h-[50px] px-5 rounded-xl border border-slate-300 dark:border-slate-700 text-[15px] font-bold cursor-pointer"
            >
              {lang === 'hi' ? 'रद्द करें' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className={`flex-1 min-h-[50px] px-5 rounded-xl text-white text-base font-bold cursor-pointer ${
                actionModal?.mode === 'unblock'
                  ? 'bg-emerald-700 hover:bg-emerald-800'
                  : 'bg-red-600 hover:bg-red-700'
              }`}
            >
              {submitting
                ? '...'
                : actionModal?.mode === 'unblock'
                  ? lang === 'hi'
                    ? 'चालू करें'
                    : 'Unblock'
                  : lang === 'hi'
                    ? 'ब्लॉक करें'
                    : 'Block'}
            </button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import {
  Ban,
  History,
  MessageCircle,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  UserPlus,
  Wallet,
} from 'lucide-react';
import { apiRequest, getApiBaseUrl } from '../services/api';
import { formatCurrency, formatDateTime } from '../utils/format';
import type { Lang } from '../utils/i18n';
import { Dialog } from './Dialog';
import { PaginationBar } from './PaginationBar';

interface UsersViewProps {
  role: string;
  lang: Lang;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function UsersView({ lang, onNotify }: UsersViewProps) {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Edit Wallet modal
  const [walletModal, setWalletModal] = useState<any | null>(null);
  const [walletBucket, setWalletBucket] = useState<'depositBalance' | 'winningBalance' | 'bonusBalance'>('depositBalance');
  const [walletAction, setWalletAction] = useState<'add' | 'deduct'>('add');
  const [walletAmount, setWalletAmount] = useState('');
  const [walletReason, setWalletReason] = useState('Admin adjustment');

  // History modal
  const [historyModal, setHistoryModal] = useState<{ user: any; data: any } | null>(null);
  const [historyLoading, setHistoryLoading] = useState(false);

  // Create User modal
  const [createModal, setCreateModal] = useState(false);
  const [newPhone, setNewPhone] = useState('');
  const [newName, setNewName] = useState('');

  // Unregistered WhatsApp List modal
  const [unregOpen, setUnregOpen] = useState(false);
  const [unregLoading, setUnregLoading] = useState(false);
  const [unregStats, setUnregStats] = useState({ totalSaved: 0, registeredCount: 0, unregisteredCount: 0 });
  const [unregNums, setUnregNums] = useState<any[]>([]);
  const [unregSearch, setUnregSearch] = useState('');
  const [unregMsg, setUnregMsg] = useState(() => `Play Ludo & Win Real Cash! Register now: ${getApiBaseUrl()}`);
  const [unregAddOpen, setUnregAddOpen] = useState(false);
  const [unregAddInput, setUnregAddInput] = useState('');
  const [unregPage, setUnregPage] = useState(1);

  async function load(p = page, q = search) {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ page: String(p), limit: '30', ...(q.trim() ? { search: q.trim() } : {}) });
      const res = await apiRequest<any>(`/api/admin/users?${qs.toString()}`);
      setUsers(Array.isArray(res?.data) ? res.data : []);
      setTotalPages(Number(res?.totalPages || 1));
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to load users', 'error');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load(page, search);
  }, [page]);

  async function handleToggleBlock(u: any) {
    const id = String(u._id || u.id);
    try {
      await apiRequest('/api/admin/users/toggle-block', {
        method: 'POST',
        body: JSON.stringify({ userId: id, id, isBlocked: !u.isBlocked }),
      });
      onNotify(u.isBlocked ? 'User unblocked' : 'User blocked');
      load(page, search);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to update status', 'error');
    }
  }

  async function handleWalletUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!walletModal) return;
    const amt = Number(walletAmount);
    if (!Number.isFinite(amt) || amt <= 0) {
      onNotify('Enter a valid amount', 'error');
      return;
    }
    const id = String(walletModal._id || walletModal.id);
    try {
      await apiRequest(`/api/admin/wallet/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          amount: amt,
          type: walletAction,
          action: walletAction,
          walletType: walletBucket,
          bucket: walletBucket,
          reason: walletReason.trim() || 'Admin adjustment',
        }),
      });
      onNotify('Wallet updated');
      setWalletModal(null);
      setWalletAmount('');
      load(page, search);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Wallet update failed', 'error');
    }
  }

  async function openHistory(u: any) {
    const id = String(u._id || u.id);
    setHistoryModal({ user: u, data: null });
    setHistoryLoading(true);
    try {
      const res = await apiRequest<any>(`/api/admin/user/${id}/history`);
      setHistoryModal({ user: u, data: res?.data || res });
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to load history', 'error');
      setHistoryModal(null);
    } finally {
      setHistoryLoading(false);
    }
  }

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/users/create', {
        method: 'POST',
        body: JSON.stringify({ phone: newPhone.trim(), name: newName.trim() }),
      });
      onNotify('User created');
      setCreateModal(false);
      setNewPhone('');
      setNewName('');
      load(1, search);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Create user failed', 'error');
    }
  }

  async function loadUnreg() {
    setUnregLoading(true);
    try {
      const res = await apiRequest<any>('/api/admin/unregistered-contacts');
      setUnregStats({
        totalSaved: Number(res?.totalSaved || 0),
        registeredCount: Number(res?.registeredCount || 0),
        unregisteredCount: Number(res?.unregisteredCount || 0),
      });
      setUnregNums(Array.isArray(res?.numbers) ? res.numbers : []);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to load unregistered list', 'error');
    } finally {
      setUnregLoading(false);
    }
  }

  async function handleSaveUnregNumbers() {
    if (!unregAddInput.trim()) return;
    try {
      const res = await apiRequest<any>('/api/admin/unregistered-contacts/add', {
        method: 'POST',
        body: JSON.stringify({ numbers: unregAddInput }),
      });
      onNotify(`Saved ${res?.addedCount || 0} numbers`);
      setUnregAddInput('');
      setUnregAddOpen(false);
      loadUnreg();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to add numbers', 'error');
    }
  }

  async function handleSendUnregWa(phone: string) {
    const url = `https://wa.me/91${phone}${unregMsg.trim() ? `?text=${encodeURIComponent(unregMsg.trim())}` : ''}`;
    window.open(url, '_blank', 'noopener,noreferrer');
    try {
      await apiRequest('/api/admin/unregistered-contacts/mark-wa', {
        method: 'POST',
        body: JSON.stringify({ phone }),
      });
      setUnregNums((prev) =>
        prev.map((x) => (x.phone === phone ? { ...x, waSentAt: new Date().toISOString() } : x))
      );
    } catch {
      // non-fatal
    }
  }

  const filteredUnreg = unregSearch.trim()
    ? unregNums.filter((x) => String(x.phone).includes(unregSearch.trim()))
    : unregNums;
  const unregTotalPages = Math.max(1, Math.ceil(filteredUnreg.length / 30));
  const unregSlice = filteredUnreg.slice((unregPage - 1) * 30, unregPage * 30);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => { setUnregOpen(true); loadUnreg(); }}
            className="h-9 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Unregistered WhatsApp List</span>
          </button>
          <button
            type="button"
            onClick={() => setCreateModal(true)}
            className="h-9 px-3 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>Create User</span>
          </button>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && (setPage(1), load(1, search))}
              placeholder={lang === 'hi' ? 'नाम, मोबाइल खोजें...' : 'Search name, phone, referral...'}
              className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold"
            />
          </div>
          <button
            type="button"
            onClick={() => { setPage(1); load(1, search); }}
            className="h-9 px-3 rounded-lg bg-slate-900 dark:bg-slate-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      <div className="space-y-2.5">
        {users.length === 0 && !loading ? (
          <div className="p-8 text-center rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-500">
            No users found.
          </div>
        ) : (
          users.map((u) => {
            const id = String(u._id || u.id);
            const phone = String(u.phone || '').replace(/\D/g, '').slice(-10);
            const dep = Number(u.depositBalance ?? u.depositCash ?? 0);
            const win = Number(u.winningBalance ?? u.winningCash ?? 0);
            const bon = Number(u.bonusBalance ?? u.bonusCash ?? 0);
            const total = Number(u.wallet ?? dep + win + bon);

            return (
              <div
                key={id}
                className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                      {u.username || u.name || 'Player'}
                    </span>
                    <span className="text-xs font-bold text-slate-600 dark:text-slate-400">{u.phone || '—'}</span>
                    {u.isBlocked ? (
                      <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-700 text-[11px] font-bold">BLOCKED</span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[11px] font-bold">ACTIVE</span>
                    )}
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[11px] font-bold">
                      KYC: {u.kycStatus || 'UNVERIFIED'}
                    </span>
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-400">
                    Total: <strong>{formatCurrency(total)}</strong> (Dep: {formatCurrency(dep)} | Win: {formatCurrency(win)} | Bonus: {formatCurrency(bon)})
                  </div>
                  <div className="text-[11px] text-slate-400">Joined: {formatDateTime(u.createdAt)}</div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => { setWalletModal(u); setWalletAmount(''); }}
                    className="px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Wallet className="w-3.5 h-3.5" />
                    <span>Edit Wallet</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openHistory(u)}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <History className="w-3.5 h-3.5" />
                    <span>History</span>
                  </button>
                  {phone.length === 10 && (
                    <a
                      href={`https://wa.me/91${phone}`}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>WhatsApp</span>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => handleToggleBlock(u)}
                    className={`px-3 py-1.5 rounded-lg text-white text-xs font-bold flex items-center gap-1 cursor-pointer ${
                      u.isBlocked ? 'bg-sky-600 hover:bg-sky-700' : 'bg-red-600 hover:bg-red-700'
                    }`}
                  >
                    {u.isBlocked ? <ShieldCheck className="w-3.5 h-3.5" /> : <Ban className="w-3.5 h-3.5" />}
                    <span>{u.isBlocked ? 'Unblock' : 'Block'}</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      <PaginationBar page={page} totalPages={totalPages} onPageChange={setPage} />

      {/* Edit Wallet Modal */}
      <Dialog open={!!walletModal} onClose={() => setWalletModal(null)} title={`Edit Wallet — ${walletModal?.phone || ''}`}>
        <form onSubmit={handleWalletUpdate} className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <select
              value={walletAction}
              onChange={(e) => setWalletAction(e.target.value as any)}
              className="h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold"
            >
              <option value="add">+ Add Money</option>
              <option value="deduct">- Deduct / Penalty</option>
            </select>
            <select
              value={walletBucket}
              onChange={(e) => setWalletBucket(e.target.value as any)}
              className="h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold"
            >
              <option value="depositBalance">Deposit Wallet</option>
              <option value="winningBalance">Winning Wallet</option>
              <option value="bonusBalance">Bonus Wallet</option>
            </select>
          </div>
          <input
            type="number"
            min="1"
            step="any"
            required
            value={walletAmount}
            onChange={(e) => setWalletAmount(e.target.value)}
            placeholder="Amount (₹)"
            className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
          />
          <input
            type="text"
            value={walletReason}
            onChange={(e) => setWalletReason(e.target.value)}
            placeholder="Reason / Note"
            className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setWalletModal(null)} className="px-4 py-2 rounded-lg border text-xs font-bold cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-teal-700 text-white text-xs font-bold cursor-pointer">
              Update Wallet
            </button>
          </div>
        </form>
      </Dialog>

      {/* User History Modal */}
      <Dialog open={!!historyModal} onClose={() => setHistoryModal(null)} title={`History — ${historyModal?.user?.phone || ''}`}>
        {historyLoading ? (
          <div className="py-8 text-center text-sm text-slate-500">Loading history...</div>
        ) : (
          <div className="space-y-3 max-h-[65vh] overflow-y-auto text-xs">
            <div className="font-bold text-slate-700 dark:text-slate-300">Recent Transactions</div>
            {(historyModal?.data?.transactions || []).slice(0, 20).map((t: any, idx: number) => (
              <div key={t._id || idx} className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 flex justify-between gap-2">
                <div>
                  <div className="font-bold">{t.type || t.txType}</div>
                  <div className="text-slate-500">{t.description || '—'}</div>
                  <div className="text-[10px] text-slate-400">{formatDateTime(t.createdAt)}</div>
                </div>
                <div className="font-extrabold">{formatCurrency(Number(t.amount || 0))}</div>
              </div>
            ))}
            {(!historyModal?.data?.transactions || historyModal.data.transactions.length === 0) && (
              <div className="text-slate-500">No transactions found.</div>
            )}
          </div>
        )}
      </Dialog>

      {/* Create User Modal */}
      <Dialog open={createModal} onClose={() => setCreateModal(false)} title="Create New Player">
        <form onSubmit={handleCreateUser} className="space-y-3">
          <input
            type="text"
            required
            value={newPhone}
            onChange={(e) => setNewPhone(e.target.value)}
            placeholder="10-digit mobile number"
            className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
          />
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Player Name (optional)"
            className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCreateModal(false)} className="px-4 py-2 rounded-lg border text-xs font-bold cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-teal-700 text-white text-xs font-bold cursor-pointer">
              Create User
            </button>
          </div>
        </form>
      </Dialog>

      {/* Unregistered WhatsApp List Modal */}
      <Dialog open={unregOpen} onClose={() => setUnregOpen(false)} title="Unregistered WhatsApp List">
        <div className="space-y-3">
          <div className="text-xs font-bold text-slate-600 dark:text-slate-400">
            Total: {unregStats.totalSaved} | Registered (Removed): {unregStats.registeredCount} | Unregistered: {unregStats.unregisteredCount}
          </div>
          <textarea
            rows={2}
            value={unregMsg}
            onChange={(e) => setUnregMsg(e.target.value)}
            className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
            placeholder="WhatsApp invite message..."
          />
          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              value={unregSearch}
              onChange={(e) => { setUnregSearch(e.target.value); setUnregPage(1); }}
              placeholder="Search number..."
              className="flex-1 h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
            />
            <button
              type="button"
              onClick={() => setUnregAddOpen((v) => !v)}
              className="h-9 px-3 rounded-lg bg-emerald-600 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Numbers</span>
            </button>
            <button
              type="button"
              onClick={loadUnreg}
              className="h-9 px-3 rounded-lg bg-slate-800 text-white text-xs font-bold cursor-pointer"
            >
              Refresh
            </button>
          </div>
          {unregAddOpen && (
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800 space-y-2">
              <textarea
                rows={3}
                value={unregAddInput}
                onChange={(e) => setUnregAddInput(e.target.value)}
                placeholder="Paste 10-digit numbers separated by newline, comma, or space..."
                className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
              />
              <button
                type="button"
                onClick={handleSaveUnregNumbers}
                className="px-3 py-1.5 rounded-lg bg-teal-700 text-white text-xs font-bold cursor-pointer"
              >
                Save Numbers
              </button>
            </div>
          )}
          <div className="max-h-72 overflow-y-auto divide-y divide-slate-200 dark:divide-slate-800">
            {unregLoading ? (
              <div className="py-6 text-center text-xs text-slate-500">Loading...</div>
            ) : (
              unregSlice.map((item) => (
                <div key={item.phone} className="py-2 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="font-bold">+91 {item.phone}</span>{' '}
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${item.waSentAt ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}`}>
                      {item.waSentAt ? 'Messaged' : 'Pending'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSendUnregWa(item.phone)}
                    className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold cursor-pointer"
                  >
                    WhatsApp
                  </button>
                </div>
              ))
            )}
          </div>
          <PaginationBar page={unregPage} totalPages={unregTotalPages} onPageChange={setUnregPage} />
        </div>
      </Dialog>
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import { Check, RefreshCw, Search, Send, Trash2, X } from 'lucide-react';
import { apiRequest } from '../services/api';
import { formatCurrency, formatDateTime } from '../utils/format';
import type { Lang } from '../utils/i18n';
import { Dialog } from './Dialog';
import { PaginationBar } from './PaginationBar';

interface WithdrawalsViewProps {
  role: string;
  lang: Lang;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function WithdrawalsView({ lang, onNotify }: WithdrawalsViewProps) {
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [approveModal, setApproveModal] = useState<any | null>(null);
  const [utr, setUtr] = useState('');
  const [rejectModal, setRejectModal] = useState<any | null>(null);
  const [rejectReason, setRejectReason] = useState('Invalid bank/UPI details');
  const [busyId, setBusyId] = useState('');

  async function load(p = page, q = search) {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ page: String(p), limit: '30', ...(q.trim() ? { search: q.trim() } : {}) });
      const res = await apiRequest<any>(`/api/admin/withdrawals?${qs.toString()}`);
      const list = res?.data || res?.withdrawals || [];
      setRows(Array.isArray(list) ? list : []);
      setTotalPages(Number(res?.totalPages || 1));
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to load withdrawals', 'error');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load(page, search);
  }, [page]);

  const filtered = rows.filter((r) => {
    const st = String(r.status || '').toUpperCase();
    if (filter === 'pending') return ['PENDING', 'REQUESTED', '2'].includes(st);
    if (filter === 'approved') return ['APPROVED', 'SUCCESS', 'PAID', 'COMPLETED'].includes(st);
    if (filter === 'rejected') return ['REJECTED', 'FAILED', 'CANCELLED'].includes(st);
    return true;
  });

  async function handleApprove() {
    if (!approveModal) return;
    const id = String(approveModal._id || approveModal.id);
    setBusyId(id);
    try {
      await apiRequest('/api/admin/withdrawals/approve', {
        method: 'POST',
        body: JSON.stringify({ id, withdrawalId: id, utr: utr.trim() || undefined }),
      });
      onNotify('Withdrawal approved');
      setApproveModal(null);
      setUtr('');
      load(page, search);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Approve failed', 'error');
    } finally {
      setBusyId('');
    }
  }

  async function handleReject() {
    if (!rejectModal) return;
    const id = String(rejectModal._id || rejectModal.id);
    setBusyId(id);
    try {
      await apiRequest('/api/admin/withdrawals/reject', {
        method: 'POST',
        body: JSON.stringify({ id, withdrawalId: id, reason: rejectReason.trim() || 'Rejected by admin' }),
      });
      onNotify('Withdrawal rejected & refunded');
      setRejectModal(null);
      load(page, search);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Reject failed', 'error');
    } finally {
      setBusyId('');
    }
  }

  async function handlePgPayout(row: any) {
    const id = String(row._id || row.id);
    setBusyId(id);
    try {
      const res = await apiRequest<any>(`/api/admin/withdraw/pgapi/${id}`, { method: 'POST' });
      onNotify(res?.message || 'Payout triggered');
      load(page, search);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Payout failed', 'error');
    } finally {
      setBusyId('');
    }
  }

  async function handleDelete(row: any) {
    const id = String(row._id || row.id);
    setBusyId(id);
    try {
      await apiRequest('/api/admin/withdrawals/delete', {
        method: 'POST',
        body: JSON.stringify({ id, withdrawalId: id }),
      });
      onNotify('Withdrawal deleted');
      load(page, search);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Delete failed', 'error');
    } finally {
      setBusyId('');
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 justify-between">
        <div className="flex flex-wrap gap-1.5">
          {(['all', 'pending', 'approved', 'rejected'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize cursor-pointer ${
                filter === tab
                  ? 'bg-teal-700 text-white'
                  : 'bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && (setPage(1), load(1, search))}
              placeholder={lang === 'hi' ? 'मोबाइल, नाम, UPI खोजें...' : 'Search phone, UPI, account...'}
              className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold"
            />
          </div>
          <button
            type="button"
            onClick={() => { setPage(1); load(1, search); }}
            className="h-9 px-3 rounded-lg bg-slate-900 dark:bg-slate-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{lang === 'hi' ? 'रिफ्रेश' : 'Refresh'}</span>
          </button>
        </div>
      </div>

      <div className="space-y-2.5">
        {filtered.length === 0 && !loading ? (
          <div className="p-8 text-center rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-500">
            No withdrawals found.
          </div>
        ) : (
          filtered.map((r) => {
            const id = String(r._id || r.id);
            const st = String(r.status || 'PENDING').toUpperCase();
            const isPending = ['PENDING', 'REQUESTED', '2'].includes(st);
            const upi = r.upiId || r.paymentDetails?.upiId;
            const acc = r.accountNumber || r.paymentDetails?.accountNumber;
            const ifsc = r.ifscCode || r.paymentDetails?.ifscCode || r.paymentDetails?.ifsc;
            const holder = r.accountHolderName || r.paymentDetails?.holderName || r.userName || r.name;

            return (
              <div
                key={id}
                className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-lg font-extrabold text-slate-900 dark:text-slate-100">
                      {formatCurrency(Number(r.amount || 0))}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                        isPending
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                          : ['APPROVED', 'SUCCESS', 'PAID', 'COMPLETED'].includes(st)
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : 'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300'
                      }`}
                    >
                      {st}
                    </span>
                    <span className="text-xs font-bold text-slate-600 dark:text-slate-400">
                      {r.phone || r.mobile || '—'} ({holder || 'Player'})
                    </span>
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-400 break-all">
                    {upi ? `UPI: ${upi}` : ''}
                    {acc ? ` | A/C: ${acc} (IFSC: ${ifsc || '—'})` : ''}
                    {r.utr ? ` | UTR: ${r.utr}` : ''}
                  </div>
                  <div className="text-[11px] text-slate-400">{formatDateTime(r.createdAt)}</div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  {isPending && (
                    <>
                      <button
                        type="button"
                        disabled={busyId === id}
                        onClick={() => { setApproveModal(r); setUtr(''); }}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Approve</span>
                      </button>
                      <button
                        type="button"
                        disabled={busyId === id}
                        onClick={() => handlePgPayout(r)}
                        className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Auto Pay</span>
                      </button>
                      <button
                        type="button"
                        disabled={busyId === id}
                        onClick={() => setRejectModal(r)}
                        className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Reject</span>
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    disabled={busyId === id}
                    onClick={() => handleDelete(r)}
                    className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-500 hover:text-red-600 cursor-pointer"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      <PaginationBar page={page} totalPages={totalPages} onPageChange={setPage} />

      <Dialog open={!!approveModal} onClose={() => setApproveModal(null)} title="Approve Withdrawal">
        <div className="space-y-3">
          <p className="text-sm font-semibold">
            Amount: {formatCurrency(Number(approveModal?.amount || 0))} — {approveModal?.phone}
          </p>
          <input
            type="text"
            value={utr}
            onChange={(e) => setUtr(e.target.value)}
            placeholder="Optional UTR / Reference No."
            className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setApproveModal(null)} className="px-4 py-2 rounded-lg border text-xs font-bold cursor-pointer">
              Cancel
            </button>
            <button type="button" onClick={handleApprove} className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer">
              Confirm Approve
            </button>
          </div>
        </div>
      </Dialog>

      <Dialog open={!!rejectModal} onClose={() => setRejectModal(null)} title="Reject & Refund Withdrawal">
        <div className="space-y-3">
          <input
            type="text"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="Rejection reason..."
            className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setRejectModal(null)} className="px-4 py-2 rounded-lg border text-xs font-bold cursor-pointer">
              Cancel
            </button>
            <button type="button" onClick={handleReject} className="px-4 py-2 rounded-lg bg-red-600 text-white text-xs font-bold cursor-pointer">
              Confirm Reject
            </button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}

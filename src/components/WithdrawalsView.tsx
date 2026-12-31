import React, { useEffect, useState } from 'react';
import { Check, Copy, RefreshCw, Search, Trash2, X } from 'lucide-react';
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

function getWithdrawalStatusMeta(r: any): { label: string; kind: 'pending' | 'approved' | 'rejected' } {
  const num = typeof r.status === 'number' ? r.status : Number(r.status);
  const txt = String(r.statusText || r.statusStr || r.status || '').toUpperCase();
  if (num === 2 || ['PENDING', 'REQUESTED'].includes(txt)) {
    return { label: 'PENDING', kind: 'pending' };
  }
  if (num === 1 || ['APPROVED', 'SUCCESS', 'PAID', 'COMPLETED'].includes(txt)) {
    return { label: txt === '1' ? 'APPROVED' : (txt || 'APPROVED'), kind: 'approved' };
  }
  return { label: txt === '0' ? 'REJECTED' : (txt || 'REJECTED'), kind: 'rejected' };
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
  const [copiedKey, setCopiedKey] = useState('');

  function copyValue(val: string, key: string) {
    if (!val) return;
    navigator.clipboard?.writeText(val).then(() => {
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? '' : prev)), 1500);
    }).catch(() => {});
  }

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

  const filtered = rows
    .filter((r) => {
      const meta = getWithdrawalStatusMeta(r);
      if (filter === 'all') return true;
      return meta.kind === filter;
    })
    .sort((a, b) => {
      const ak = getWithdrawalStatusMeta(a).kind === 'pending' ? 0 : 1;
      const bk = getWithdrawalStatusMeta(b).kind === 'pending' ? 0 : 1;
      return ak - bk;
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
            <span>Refresh</span>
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
            const meta = getWithdrawalStatusMeta(r);
            const isPending = meta.kind === 'pending';
            const upi = r.upiId || r.upi || r.paymentDetails?.upiId;
            const acc = r.accountNumber || r.bank?.accountNumber || r.paymentDetails?.accountNumber;
            const ifsc = r.ifscCode || r.ifsc || r.bank?.IFSCCode || r.paymentDetails?.ifsc;
            const bankName = r.bankName || r.bank?.bankName || r.paymentDetails?.bankName;
            const holder = r.holderName || r.holder_name || r.userName || r.user?.username || 'Player';
            const phone = r.phone || r.user?.phone || '—';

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
                        meta.kind === 'pending'
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                          : meta.kind === 'approved'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : 'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300'
                      }`}
                    >
                      {meta.label}
                    </span>
                    <span className="text-xs font-bold text-slate-600 dark:text-slate-400">
                      {phone} ({holder})
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1 text-xs">
                    {upi && (
                      <button
                        type="button"
                        onClick={() => copyValue(upi, `${id}-upi`)}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-mono font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <span>UPI: {upi}</span>
                        <Copy className="w-3 h-3 text-teal-600" />
                        {copiedKey === `${id}-upi` && <span className="text-[10px] text-emerald-600">Copied!</span>}
                      </button>
                    )}
                    {acc && (
                      <div className="flex flex-wrap gap-1.5">
                        {holder && (
                          <button
                            type="button"
                            onClick={() => copyValue(holder, `${id}-holder`)}
                            className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-semibold flex items-center gap-1 cursor-pointer"
                          >
                            <span>Name: {holder}</span>
                            <Copy className="w-3 h-3 text-teal-600" />
                            {copiedKey === `${id}-holder` && <span className="text-[10px] text-emerald-600">Copied!</span>}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => copyValue(acc, `${id}-acc`)}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-mono font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <span>A/C: {acc}</span>
                          <Copy className="w-3 h-3 text-teal-600" />
                          {copiedKey === `${id}-acc` && <span className="text-[10px] text-emerald-600">Copied!</span>}
                        </button>
                        {ifsc && (
                          <button
                            type="button"
                            onClick={() => copyValue(ifsc, `${id}-ifsc`)}
                            className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-mono font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <span>IFSC: {ifsc}</span>
                            <Copy className="w-3 h-3 text-teal-600" />
                            {copiedKey === `${id}-ifsc` && <span className="text-[10px] text-emerald-600">Copied!</span>}
                          </button>
                        )}
                        {bankName && (
                          <span className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold">
                            {bankName}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {formatDateTime(r.createdAt || r.time)}{r.reason ? ` • Note: ${r.reason}` : ''}
                  </div>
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

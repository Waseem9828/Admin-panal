import React, { useEffect, useState } from 'react';
import { Check, RefreshCw, Search, Trash2, X } from 'lucide-react';
import { apiRequest, resolveMediaUrl } from '../services/api';
import { formatCurrency, formatDateTime } from '../utils/format';
import type { Lang } from '../utils/i18n';
import { PaginationBar } from './PaginationBar';

interface DepositsViewProps {
  role: string;
  lang: Lang;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function DepositsView({ lang, onNotify }: DepositsViewProps) {
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [busyId, setBusyId] = useState('');

  async function load(p = page, q = search) {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ page: String(p), limit: '30', ...(q.trim() ? { search: q.trim() } : {}) });
      const res = await apiRequest<any>(`/api/admin/deposits?${qs.toString()}`);
      const list = res?.data || res?.deposits || [];
      setRows(Array.isArray(list) ? list : []);
      setTotalPages(Number(res?.totalPages || 1));
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to load deposits', 'error');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load(page, search);
  }, [page]);

  const filtered = rows.filter((r) => {
    const st = String(r.status || '').toUpperCase();
    if (filter === 'pending') return ['PENDING', 'REQUESTED', 'INITIATED', '2'].includes(st);
    if (filter === 'approved') return ['APPROVED', 'SUCCESS', 'PAID', 'COMPLETED'].includes(st);
    if (filter === 'rejected') return ['REJECTED', 'FAILED', 'CANCELLED'].includes(st);
    return true;
  });

  async function handleAction(row: any, action: 'approve' | 'reject' | 'delete') {
    const id = String(row._id || row.id);
    setBusyId(id);
    try {
      await apiRequest(`/api/admin/deposits/${action}`, {
        method: 'POST',
        body: JSON.stringify({ id, depositId: id }),
      });
      onNotify(`Deposit ${action}d`);
      load(page, search);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : `Failed to ${action}`, 'error');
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
              placeholder={lang === 'hi' ? 'मोबाइल, UTR खोजें...' : 'Search phone, UTR, txn ID...'}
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
            No deposits found.
          </div>
        ) : (
          filtered.map((r) => {
            const id = String(r._id || r.id);
            const st = String(r.status || 'PENDING').toUpperCase();
            const isPending = ['PENDING', 'REQUESTED', 'INITIATED', '2'].includes(st);
            const img = resolveMediaUrl(r.screenshot || r.image);

            return (
              <div
                key={id}
                className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-lg font-extrabold">{formatCurrency(Number(r.amount || 0))}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                        isPending
                          ? 'bg-amber-100 text-amber-800'
                          : ['APPROVED', 'SUCCESS', 'PAID', 'COMPLETED'].includes(st)
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {st}
                    </span>
                    <span className="text-xs font-bold text-slate-600 dark:text-slate-400">
                      {r.phone || r.user?.phone || '—'} ({r.userName || r.user?.name || 'Player'})
                    </span>
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-400 break-all">
                    UTR: {r.utr || r.upi_txn_id || '—'} | Txn: {r.client_txn_id || r.order_id || '—'} | Mode: {r.gatewayProvider || r.gateway || r.paymentMethod || 'UPI'}
                  </div>
                  <div className="text-[11px] text-slate-400">{formatDateTime(r.createdAt)}</div>
                  {img && (
                    <a href={img} target="_blank" rel="noreferrer" className="inline-block text-xs font-bold text-teal-600 underline">
                      View Payment Screenshot
                    </a>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  {isPending && (
                    <>
                      <button
                        type="button"
                        disabled={busyId === id}
                        onClick={() => handleAction(r, 'approve')}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Approve</span>
                      </button>
                      <button
                        type="button"
                        disabled={busyId === id}
                        onClick={() => handleAction(r, 'reject')}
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
                    onClick={() => handleAction(r, 'delete')}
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
    </div>
  );
}

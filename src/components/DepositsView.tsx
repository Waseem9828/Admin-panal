import React, { useEffect, useState } from 'react';
import { CheckCircle2, ReceiptText } from 'lucide-react';
import { apiRequest } from '../services/api';
import type { AdminRole, DepositRequest } from '../types/admin';
import { formatCurrency, formatDateTime } from '../utils/format';
import type { Lang } from '../utils/i18n';
import { Dialog } from './Dialog';
import { PaginationBar } from './PaginationBar';
import { StatusText } from './StatusText';

const PAGE_SIZE = 20;

interface DepositsViewProps {
  role: AdminRole;
  lang: Lang;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function DepositsView({ lang, onNotify }: DepositsViewProps) {
  const [deposits, setDeposits] = useState<DepositRequest[]>([]);
  const [filter, setFilter] = useState<'all' | 'approved' | 'pending' | 'rejected'>('all');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [inspect, setInspect] = useState<DepositRequest | null>(null);

  async function load(status = filter, targetPage = page) {
    setLoading(true);
    try {
      const res = await apiRequest<{
        deposits: DepositRequest[];
        total?: number;
        page?: number;
        totalPages?: number;
      }>(`/api/admin/deposits?status=${status}&page=${targetPage}&limit=${PAGE_SIZE}`);
      setDeposits(res.deposits);
      setTotal(res.total ?? res.deposits.length);
      setPage(res.page ?? targetPage);
      setTotalPages(res.totalPages ?? 1);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to load deposits', 'error');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load(filter, page);
  }, [filter, page]);

  const tabs: { id: typeof filter; en: string; hi: string }[] = [
    { id: 'all', en: 'All', hi: 'सभी' },
    { id: 'approved', en: 'Success', hi: 'सफल' },
    { id: 'pending', en: 'Pending', hi: 'बाकी' },
    { id: 'rejected', en: 'Failed', hi: 'फेल' },
  ];

  return (
    <div className="space-y-3 sm:space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
        <p className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-400">
          {lang === 'hi'
            ? 'गेटवे से पैसे अपने आप जुड़ते हैं — रसीद देखें'
            : 'Auto-added by gateway — tap Receipt to view'}
        </p>
        <div className="grid grid-cols-4 sm:flex items-center gap-1 p-1 rounded-xl bg-slate-200/80 dark:bg-slate-800">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setFilter(tab.id);
                setPage(1);
              }}
              className={`min-h-[38px] px-2.5 sm:px-3.5 text-xs sm:text-sm font-bold rounded-lg cursor-pointer whitespace-nowrap transition-colors ${
                filter === tab.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {lang === 'hi' ? tab.hi : tab.en}
            </button>
          ))}
        </div>
      </div>

      {/* Compact 20-per-page Hairline List — Receipt button ONLY */}
      {loading ? (
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-[58px] animate-pulse" />
          ))}
        </div>
      ) : deposits.length === 0 ? (
        <div className="p-8 text-center rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <p className="text-base font-bold text-slate-700 dark:text-slate-300">
            {lang === 'hi' ? 'कोई जमा रिकॉर्ड नहीं है' : 'No deposits found'}
          </p>
        </div>
      ) : (
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
          {deposits.map((d, idx) => {
            const rowNum = (page - 1) * PAGE_SIZE + idx + 1;
            return (
              <div
                key={d.id}
                className="px-3 py-2.5 sm:px-4 sm:py-3 flex items-center justify-between gap-2 hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
              >
                <div className="min-w-0 flex items-center gap-2">
                  <span className="text-xs font-extrabold tabular-nums text-slate-400 w-5 shrink-0">
                    {rowNum}.
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm sm:text-[15px] font-extrabold text-slate-900 dark:text-slate-100 truncate leading-tight">
                      {d.userName}
                    </div>
                    <div className="text-[11px] font-mono font-semibold text-slate-500 dark:text-slate-400 truncate">
                      {d.upiTransactionId} · {formatDateTime(d.requestDate)}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div className="text-right">
                    <div className="text-sm sm:text-base font-extrabold tabular-nums text-emerald-700 dark:text-emerald-400 leading-tight">
                      {formatCurrency(d.amount)}
                    </div>
                    <div className="mt-0.5 flex justify-end">
                      <StatusText status={d.status} lang={lang} />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInspect(d)}
                    className="min-h-[36px] inline-flex items-center justify-center gap-1 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs font-bold cursor-pointer whitespace-nowrap"
                  >
                    <ReceiptText className="w-3.5 h-3.5 shrink-0" />
                    <span>{lang === 'hi' ? 'रसीद' : 'Receipt'}</span>
                  </button>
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

      {/* Read-Only Receipt Modal */}
      <Dialog
        open={Boolean(inspect)}
        onClose={() => setInspect(null)}
        title={lang === 'hi' ? 'पेमेंट रसीद (Receipt)' : 'Transaction Receipt'}
        subtitle={inspect ? inspect.userName : ''}
        size="md"
      >
        {inspect && (
          <div className="space-y-5">
            <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-center">
              <div className="mx-auto w-14 h-14 rounded-full bg-emerald-100 dark:bg-emerald-950/60 flex items-center justify-center text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div className="mt-3 text-4xl font-extrabold tabular-nums text-slate-900 dark:text-slate-100">
                {formatCurrency(inspect.amount)}
              </div>
              <div className="mt-1">
                <StatusText status={inspect.status} lang={lang} size="md" />
              </div>

              <div className="mt-6 text-left divide-y divide-slate-200 dark:divide-slate-800 border-t border-slate-200 dark:border-slate-800 text-[15px]">
                <div className="py-3 flex justify-between gap-3">
                  <span className="text-slate-500 font-semibold">{lang === 'hi' ? 'खिलाड़ी' : 'Player'}</span>
                  <span className="font-bold text-right">{inspect.userName}</span>
                </div>
                <div className="py-3 flex justify-between gap-3">
                  <span className="text-slate-500 font-semibold">{lang === 'hi' ? 'मोबाइल' : 'Mobile'}</span>
                  <span className="font-mono font-bold">{inspect.userMobile}</span>
                </div>
                <div className="py-3 flex justify-between gap-3">
                  <span className="text-slate-500 font-semibold">UTR</span>
                  <span className="font-mono font-bold">{inspect.upiTransactionId}</span>
                </div>
                <div className="py-3 flex justify-between gap-3">
                  <span className="text-slate-500 font-semibold">UPI ID</span>
                  <span className="font-mono font-bold truncate">{inspect.payerUpiId}</span>
                </div>
                <div className="py-3 flex justify-between gap-3">
                  <span className="text-slate-500 font-semibold">{lang === 'hi' ? 'बैंक' : 'Bank'}</span>
                  <span className="font-bold text-right">{inspect.bankName}</span>
                </div>
                <div className="py-3 flex justify-between gap-3">
                  <span className="text-slate-500 font-semibold">{lang === 'hi' ? 'समय' : 'Date & Time'}</span>
                  <span className="font-bold text-right">{formatDateTime(inspect.requestDate)}</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setInspect(null)}
              className="w-full min-h-[50px] px-5 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-base font-bold cursor-pointer"
            >
              {lang === 'hi' ? 'बंद करें' : 'Close'}
            </button>
          </div>
        )}
      </Dialog>
    </div>
  );
}

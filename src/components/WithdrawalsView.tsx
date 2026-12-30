import React, { useEffect, useState } from 'react';
import { Check, Copy, QrCode, XCircle } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { apiRequest } from '../services/api';
import type { AdminRole, WithdrawalRequest } from '../types/admin';
import { canPerform, formatCurrency, formatDateTime } from '../utils/format';
import type { Lang } from '../utils/i18n';
import { Dialog } from './Dialog';
import { PaginationBar } from './PaginationBar';
import { StatusText } from './StatusText';

const PAGE_SIZE = 20;

interface WithdrawalsViewProps {
  role: AdminRole;
  lang: Lang;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

function buildUpiUri(w: WithdrawalRequest): string {
  if (!w.upiId) return '';
  const params = new URLSearchParams({
    pa: w.upiId,
    pn: w.userName,
    am: w.amount.toFixed(2),
    cu: 'INR',
    tn: `Withdrawal ${w.id}`,
  });
  return `upi://pay?${params.toString()}`;
}

export function WithdrawalsView({ role, lang, onNotify }: WithdrawalsViewProps) {
  const [items, setItems] = useState<WithdrawalRequest[]>([]);
  const [filter, setFilter] = useState<'pending' | 'paid' | 'rejected' | 'all'>('pending');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const [approveModal, setApproveModal] = useState<WithdrawalRequest | null>(null);
  const [utrRef, setUtrRef] = useState('');
  const [copiedUpi, setCopiedUpi] = useState(false);

  const [rejectModal, setRejectModal] = useState<WithdrawalRequest | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [busyId, setBusyId] = useState('');

  const canWrite = canPerform(role, 'withdrawals:write');

  async function load(status = filter, targetPage = page) {
    setLoading(true);
    try {
      const res = await apiRequest<{
        withdrawals: WithdrawalRequest[];
        total?: number;
        page?: number;
        totalPages?: number;
      }>(`/api/admin/withdrawals?status=${status}&page=${targetPage}&limit=${PAGE_SIZE}`);
      setItems(res.withdrawals);
      setTotal(res.total ?? res.withdrawals.length);
      setPage(res.page ?? targetPage);
      setTotalPages(res.totalPages ?? 1);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to load withdrawals', 'error');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load(filter, page);
  }, [filter, page]);

  function openApproveDialog(w: WithdrawalRequest) {
    setUtrRef(w.paymentReference || '');
    setCopiedUpi(false);
    setApproveModal(w);
  }

  async function copyUpiId(upiId: string) {
    try {
      await navigator.clipboard.writeText(upiId);
      setCopiedUpi(true);
      window.setTimeout(() => setCopiedUpi(false), 1800);
    } catch {
      onNotify(lang === 'hi' ? 'UPI कॉपी नहीं हुआ' : 'Could not copy UPI ID.', 'error');
    }
  }

  async function handleConfirmApprove(e: React.FormEvent) {
    e.preventDefault();
    if (!approveModal) return;
    setBusyId(approveModal.id);
    try {
      await apiRequest(`/api/admin/withdrawals/${approveModal.id}/mark-paid`, {
        method: 'POST',
        idempotencyKey: `idem-pay-${approveModal.id}`,
        body: JSON.stringify({
          paymentReference: utrRef.trim() || undefined,
        }),
      });
      onNotify(
        lang === 'hi'
          ? `${approveModal.userName} का ${formatCurrency(approveModal.amount)} पास हो गया!`
          : `Approved ${formatCurrency(approveModal.amount)} for ${approveModal.userName}.`
      );
      setApproveModal(null);
      setUtrRef('');
      await load(filter);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Approval failed', 'error');
    } finally {
      setBusyId('');
    }
  }

  async function handleReject(e: React.FormEvent) {
    e.preventDefault();
    if (!rejectModal) return;
    setBusyId(rejectModal.id);
    try {
      await apiRequest(`/api/admin/withdrawals/${rejectModal.id}/reject`, {
        method: 'POST',
        body: JSON.stringify({ reason: rejectReason }),
      });
      onNotify(
        lang === 'hi'
          ? `${rejectModal.userName} की निकासी रद्द हो गई`
          : `Rejected withdrawal for ${rejectModal.userName}.`
      );
      setRejectModal(null);
      setRejectReason('');
      await load(filter);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Rejection failed', 'error');
    } finally {
      setBusyId('');
    }
  }

  const tabs: { id: typeof filter; en: string; hi: string }[] = [
    { id: 'pending', en: 'Pending', hi: 'बाकी' },
    { id: 'paid', en: 'Paid', hi: 'भुगतान हुआ' },
    { id: 'rejected', en: 'Rejected', hi: 'रद्द' },
    { id: 'all', en: 'All', hi: 'सभी' },
  ];

  return (
    <div className="space-y-3 sm:space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
        <p className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-400">
          {lang === 'hi'
            ? 'UPI पर QR स्कैन करके पैसे भेजें और पास करें'
            : 'Scan QR for UPI, pay, and tap Approve'}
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

      {/* Compact 20-per-page Hairline List */}
      {loading ? (
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-[68px] animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="p-8 text-center rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <p className="text-base font-bold text-slate-700 dark:text-slate-300">
            {lang === 'hi' ? 'कोई निकासी अनुरोध नहीं है' : 'No withdrawal requests here'}
          </p>
        </div>
      ) : (
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
          {items.map((w, idx) => {
            const actionable = canWrite && (w.status === 'pending' || w.status === 'approved');
            const rowNum = (page - 1) * PAGE_SIZE + idx + 1;
            return (
              <div
                key={w.id}
                className="px-3 py-2.5 sm:px-4 sm:py-3 flex flex-col gap-2 hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0 flex items-center gap-2">
                    <span className="text-xs font-extrabold tabular-nums text-slate-400 w-5 shrink-0">
                      {rowNum}.
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-sm sm:text-[15px] font-extrabold text-slate-900 dark:text-slate-100 truncate">
                          {w.userName}
                        </span>
                        <span className="text-[11px] font-bold text-teal-700 dark:text-teal-400 shrink-0">
                          · {w.method === 'upi' ? 'UPI' : lang === 'hi' ? 'बैंक' : 'Bank'}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono font-semibold text-slate-500 dark:text-slate-400 truncate">
                        {w.method === 'upi' ? w.upiId : `${w.bankDetails?.bankName} · ${w.bankDetails?.accountNumber}`}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-sm sm:text-base font-extrabold tabular-nums text-slate-900 dark:text-slate-100 leading-tight">
                      {formatCurrency(w.amount)}
                    </div>
                    <div className="mt-0.5 flex justify-end">
                      <StatusText status={w.status} lang={lang} />
                    </div>
                  </div>
                </div>

                {(actionable || w.paymentReference) && (
                  <div className="flex items-center justify-between gap-2 pl-7">
                    <span className="text-[11px] font-mono font-semibold text-slate-500 truncate">
                      {w.paymentReference ? `UTR: ${w.paymentReference}` : formatDateTime(w.requestDate)}
                    </span>
                    {actionable && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => openApproveDialog(w)}
                          className="min-h-[36px] inline-flex items-center justify-center gap-1 px-3 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                        >
                          {w.method === 'upi' && <QrCode className="w-3.5 h-3.5 shrink-0" />}
                          <span>{w.method === 'upi' ? (lang === 'hi' ? 'QR & पास' : 'QR & Approve') : (lang === 'hi' ? 'पास करें' : 'Approve')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRejectReason('');
                            setRejectModal(w);
                          }}
                          className="min-h-[36px] inline-flex items-center justify-center gap-1 px-2.5 rounded-lg border border-red-300 dark:border-red-800 text-red-700 dark:text-red-400 text-xs font-bold cursor-pointer whitespace-nowrap"
                        >
                          <XCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>{lang === 'hi' ? 'रद्द' : 'Reject'}</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}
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

      {/* UPI QR Scan & Approve Dialog (UTR Optional) */}
      <Dialog
        open={Boolean(approveModal)}
        onClose={() => setApproveModal(null)}
        title={
          approveModal?.method === 'upi'
            ? lang === 'hi'
              ? 'QR स्कैन करें और पास करें'
              : 'Scan QR & Approve'
            : lang === 'hi'
              ? 'निकासी पास करें'
              : 'Approve Withdrawal'
        }
        subtitle={approveModal ? approveModal.userName : ''}
        size="sm"
      >
        {approveModal && (
          <form onSubmit={handleConfirmApprove} className="space-y-5">
            {approveModal.method === 'upi' && approveModal.upiId ? (
              <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col items-center text-center">
                <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm">
                  <QRCodeSVG
                    value={buildUpiUri(approveModal)}
                    size={210}
                    level="M"
                    includeMargin={false}
                    fgColor="#0F172A"
                    bgColor="#FFFFFF"
                  />
                </div>
                <div className="mt-4 text-4xl font-extrabold tabular-nums text-slate-900 dark:text-slate-100">
                  {formatCurrency(approveModal.amount)}
                </div>
                <p className="mt-1 text-sm font-medium text-slate-600 dark:text-slate-400">
                  {lang === 'hi'
                    ? 'किसी भी UPI ऐप से स्कैन करके पैसे भेजें'
                    : 'Scan with PhonePe / GPay / Paytm'}
                </p>
                <button
                  type="button"
                  onClick={() => copyUpiId(approveModal.upiId!)}
                  className="mt-3 min-h-[44px] inline-flex items-center gap-2 px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono font-bold text-slate-900 dark:text-slate-100 cursor-pointer"
                >
                  <span>{approveModal.upiId}</span>
                  {copiedUpi ? (
                    <Check className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <Copy className="w-4 h-4 text-slate-400" />
                  )}
                </button>
              </div>
            ) : (
              <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-[15px] space-y-2.5">
                <div className="flex justify-between gap-3">
                  <span className="text-slate-500 font-semibold">{lang === 'hi' ? 'नाम' : 'Name'}</span>
                  <span className="font-bold text-right">{approveModal.bankDetails?.accountHolder}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-slate-500 font-semibold">{lang === 'hi' ? 'बैंक' : 'Bank'}</span>
                  <span className="font-bold text-right">{approveModal.bankDetails?.bankName}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-slate-500 font-semibold">{lang === 'hi' ? 'खाता नंबर' : 'Account'}</span>
                  <span className="font-mono font-bold">{approveModal.bankDetails?.accountNumber}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-slate-500 font-semibold">IFSC</span>
                  <span className="font-mono font-bold">{approveModal.bankDetails?.ifsc}</span>
                </div>
                <div className="flex justify-between pt-3 border-t border-slate-200 dark:border-slate-800 items-baseline">
                  <span className="text-slate-600 font-bold">{lang === 'hi' ? 'कुल रकम' : 'Amount'}</span>
                  <span className="text-3xl font-extrabold tabular-nums text-slate-900 dark:text-slate-100">
                    {formatCurrency(approveModal.amount)}
                  </span>
                </div>
              </div>
            )}

            <div>
              <label className="block text-[15px] font-bold text-slate-800 dark:text-slate-200 mb-1.5">
                {lang === 'hi' ? 'UTR नंबर (ज़रूरी नहीं)' : 'UTR Number (Optional)'}
              </label>
              <input
                value={utrRef}
                onChange={(e) => setUtrRef(e.target.value)}
                placeholder={lang === 'hi' ? 'अगर हो तो लिखें, वरना खाली छोड़ें' : 'Leave blank if not needed'}
                className="w-full min-h-[48px] px-4 text-base font-mono rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
            </div>

            <div className="flex flex-col-reverse sm:flex-row gap-3">
              <button
                type="button"
                onClick={() => setApproveModal(null)}
                className="min-h-[50px] px-5 rounded-xl border border-slate-300 dark:border-slate-700 text-[15px] font-bold cursor-pointer"
              >
                {lang === 'hi' ? 'बंद करें' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={Boolean(busyId)}
                className="flex-1 min-h-[50px] px-5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-base font-bold cursor-pointer disabled:opacity-60"
              >
                {busyId === approveModal.id
                  ? lang === 'hi'
                    ? 'हो रहा है...'
                    : 'Approving...'
                  : lang === 'hi'
                    ? 'पास करें (Approve)'
                    : 'Approve Request'}
              </button>
            </div>
          </form>
        )}
      </Dialog>

      {/* Reject Modal */}
      <Dialog
        open={Boolean(rejectModal)}
        onClose={() => setRejectModal(null)}
        title={lang === 'hi' ? 'निकासी रद्द करें' : 'Reject Withdrawal'}
        subtitle={rejectModal ? `${rejectModal.userName} · ${formatCurrency(rejectModal.amount)}` : ''}
        size="sm"
      >
        <form onSubmit={handleReject} className="space-y-4">
          <label className="block text-[15px] font-bold text-slate-800 dark:text-slate-200">
            {lang === 'hi' ? 'रद्द करने का कारण लिखें' : 'Write reason'}
          </label>
          <textarea
            required
            minLength={4}
            rows={3}
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder={lang === 'hi' ? 'जैसे: गलत UPI आईडी' : 'e.g. Wrong UPI ID'}
            className="w-full px-4 py-3 text-base rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
          />
          <div className="flex flex-col-reverse sm:flex-row gap-3">
            <button
              type="button"
              onClick={() => setRejectModal(null)}
              className="min-h-[50px] px-5 rounded-xl border border-slate-300 dark:border-slate-700 text-[15px] font-bold cursor-pointer"
            >
              {lang === 'hi' ? 'वापस' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={Boolean(busyId)}
              className="flex-1 min-h-[50px] px-5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-base font-bold cursor-pointer"
            >
              {lang === 'hi' ? 'रद्द करें' : 'Reject'}
            </button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import { Check, RefreshCw, X } from 'lucide-react';
import { apiRequest, resolveMediaUrl } from '../services/api';
import { formatDateTime } from '../utils/format';
import type { Lang } from '../utils/i18n';

interface KycViewProps {
  lang: Lang;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function KycView({ onNotify }: KycViewProps) {
  const [tab, setTab] = useState<'pending' | 'all'>('pending');
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [zoomImage, setZoomImage] = useState('');

  async function load(activeTab = tab) {
    setLoading(true);
    try {
      const endpoint = activeTab === 'pending' ? '/api/admin/pending-kyc' : '/api/admin/kyc';
      const res = await apiRequest<any>(endpoint);
      const list = Array.isArray(res?.data || res?.users) ? (res?.data || res?.users) : [];
      list.sort((a: any, b: any) => {
        const aPending = a.status === 2 || a.kycStatus === 'PENDING' ? 0 : 1;
        const bPending = b.status === 2 || b.kycStatus === 'PENDING' ? 0 : 1;
        return aPending - bPending;
      });
      setRows(list);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to load KYC requests', 'error');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load(tab);
  }, [tab]);

  async function handleDecision(row: any, status: 'VERIFIED' | 'REJECTED') {
    const id = String(row._id || row.id || row.userId?._id || row.userId);
    try {
      await apiRequest(`/api/admin/update-kyc/${id}`, {
        method: 'POST',
        body: JSON.stringify({
          userId: id,
          id,
          status: status === 'VERIFIED' ? 1 : 0,
          verified: status === 'VERIFIED',
        }),
      });
      onNotify(`KYC ${status === 'VERIFIED' ? 'Approved' : 'Rejected'}`);
      load(tab);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'KYC update failed', 'error');
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setTab('pending')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
              tab === 'pending' ? 'bg-teal-700 text-white' : 'bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700'
            }`}
          >
            Pending KYC
          </button>
          <button
            type="button"
            onClick={() => setTab('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
              tab === 'all' ? 'bg-teal-700 text-white' : 'bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700'
            }`}
          >
            All KYC
          </button>
        </div>
        <button
          type="button"
          onClick={() => load(tab)}
          className="h-9 px-3 rounded-lg bg-slate-900 dark:bg-slate-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      <div className="space-y-2.5">
        {rows.length === 0 && !loading ? (
          <div className="p-8 text-center rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-500">
            No KYC records found.
          </div>
        ) : (
          rows.map((r) => {
            const id = String(r._id || r.id || r.userId?._id || r.userId);
            const kd = r.kycDetails || r;
            const front = resolveMediaUrl(kd.documentImageFront || r.documentImageFront || r.documentFront);
            const back = resolveMediaUrl(kd.documentImageBack || r.documentImageBack || r.documentBack);
            const st = r.status === 1 || r.kycStatus === 'VERIFIED'
              ? 'VERIFIED'
              : r.status === 0 || r.kycStatus === 'REJECTED'
                ? 'REJECTED'
                : 'PENDING';
            const displayName = kd.fullName || r.name || r.kycName || r.userId?.username || 'Player';
            const aadhaar = kd.maskedAadhaar || r.adharCardNo || r.aadhaarNumber || '—';

            return (
              <div
                key={id}
                className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-extrabold">{displayName}</span>
                    <span className="font-bold text-slate-500">{r.phone || r.userId?.phone || '—'}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                      st === 'VERIFIED' ? 'bg-emerald-100 text-emerald-700' : st === 'REJECTED' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-800'
                    }`}>
                      {st}
                    </span>
                  </div>
                  <div className="text-slate-600 dark:text-slate-400">
                    Aadhaar: {aadhaar} | DOB: {kd.dob ? String(kd.dob).slice(0, 10) : '—'}
                  </div>
                  {(front || back) && (
                    <div className="flex flex-wrap gap-2">
                      {front && (
                        <button type="button" onClick={() => setZoomImage(front)} className="cursor-pointer">
                          <img
                            src={front}
                            alt="KYC Front"
                            referrerPolicy="no-referrer"
                            className="w-24 h-16 rounded-lg object-cover border border-slate-300 dark:border-slate-700"
                          />
                        </button>
                      )}
                      {back && (
                        <button type="button" onClick={() => setZoomImage(back)} className="cursor-pointer">
                          <img
                            src={back}
                            alt="KYC Back"
                            referrerPolicy="no-referrer"
                            className="w-24 h-16 rounded-lg object-cover border border-slate-300 dark:border-slate-700"
                          />
                        </button>
                      )}
                    </div>
                  )}
                  <div className="text-[11px] text-slate-400">{formatDateTime(r.updatedAt || r.createdAt)}</div>
                </div>

                {st !== 'VERIFIED' && (
                  <div className="flex gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleDecision(r, 'VERIFIED')}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Verify</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDecision(r, 'REJECTED')}
                      className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Reject</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {zoomImage && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setZoomImage('')}
        >
          <button
            type="button"
            onClick={() => setZoomImage('')}
            className="absolute top-4 right-4 p-2 rounded-full bg-white text-slate-900 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={zoomImage}
            alt="KYC Document Zoom"
            referrerPolicy="no-referrer"
            className="max-w-full max-h-[90vh] rounded-xl object-contain"
          />
        </div>
      )}
    </div>
  );
}

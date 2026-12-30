import React, { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { apiRequest } from '../services/api';
import { formatCurrency, formatDateTime } from '../utils/format';
import type { Lang } from '../utils/i18n';

interface ReportsViewProps {
  lang: Lang;
}

export function ReportsView({ lang }: ReportsViewProps) {
  const [tab, setTab] = useState<'commission' | 'bonus' | 'penalty'>('commission');
  const [rows, setRows] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  async function load(activeTab = tab) {
    setLoading(true);
    try {
      if (activeTab === 'commission') {
        const res = await apiRequest<any>('/api/admin/commission-reports');
        setSummary(res?.summary || res?.data?.summary || null);
        const list = res?.reports || res?.data?.reports || res?.data || [];
        setRows(Array.isArray(list) ? list : []);
      } else if (activeTab === 'bonus') {
        const res = await apiRequest<any>('/api/admin/bonus/1');
        setSummary(null);
        const list = res?.transactions || res?.bonus || res?.data?.transactions || res?.data || [];
        setRows(Array.isArray(list) ? list : []);
      } else {
        const res = await apiRequest<any>('/api/admin/penalty/1');
        setSummary(null);
        const list = res?.transactions || res?.penalty || res?.data?.transactions || res?.data || [];
        setRows(Array.isArray(list) ? list : []);
      }
    } catch {
      setRows([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load(tab);
  }, [tab]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex gap-1.5">
          {([
            { id: 'commission', label: lang === 'hi' ? 'कमीशन रिपोर्ट' : 'Commission' },
            { id: 'bonus', label: lang === 'hi' ? 'बोनस हिस्ट्री' : 'Bonus History' },
            { id: 'penalty', label: lang === 'hi' ? 'पेनल्टी हिस्ट्री' : 'Penalty History' },
          ] as const).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                tab === t.id ? 'bg-teal-700 text-white' : 'bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700'
              }`}
            >
              {t.label}
            </button>
          ))}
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

      {summary && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <div className="text-xs font-bold text-slate-500">Total Commission</div>
            <div className="text-lg font-extrabold">{formatCurrency(Number(summary.totalPlatformCommission ?? summary.totalCommission ?? 0))}</div>
          </div>
          <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <div className="text-xs font-bold text-slate-500">Total Battle Pool</div>
            <div className="text-lg font-extrabold">{formatCurrency(Number(summary.totalBattlePool ?? summary.totalPool ?? 0))}</div>
          </div>
          <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <div className="text-xs font-bold text-slate-500">Settled Matches</div>
            <div className="text-lg font-extrabold">{Number(summary.settledBattlesCount ?? summary.totalMatches ?? rows.length ?? 0)}</div>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {rows.map((r, idx) => (
          <div
            key={r._id || idx}
            className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 text-xs"
          >
            <div>
              <div className="font-bold">
                {r.phone || r.user?.phone || (r.roomCode ? `Room ${r.roomCode}` : 'Entry')}
                {r.creatorName || r.joinerName ? ` (${r.creatorName || '—'} vs ${r.joinerName || '—'})` : ''}
                {r.description ? ` — ${r.description}` : ''}
              </div>
              <div className="text-[11px] text-slate-400">{formatDateTime(r.createdAt || r.settledAt)}</div>
            </div>
            <div className="text-sm font-extrabold text-teal-700 dark:text-teal-400">
              {formatCurrency(Number(r.platformCommission ?? r.commissionAmount ?? r.amount ?? 0))}
            </div>
          </div>
        ))}
        {!loading && rows.length === 0 && (
          <div className="p-8 text-center rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-500">
            No records found.
          </div>
        )}
      </div>
    </div>
  );
}

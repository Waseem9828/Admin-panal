import React, { useEffect, useState } from 'react';
import { Bot, CreditCard, Database, RefreshCw, Trash2 } from 'lucide-react';
import { apiRequest } from '../services/api';
import { formatCurrency, formatDateTime } from '../utils/format';
import type { Lang } from '../utils/i18n';

interface ToolsViewProps {
  lang: Lang;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function ToolsView({ onNotify }: ToolsViewProps) {
  const [storage, setStorage] = useState<any>(null);
  const [billing, setBilling] = useState<any>(null);
  const [telegram, setTelegram] = useState<any>(null);
  const [botToken, setBotToken] = useState('');
  const [chatId, setChatId] = useState('');
  const [loading, setLoading] = useState(true);

  async function loadAll() {
    setLoading(true);
    try {
      const [st, bl, tg] = await Promise.all([
        apiRequest<any>('/api/admin/storage/stats').catch(() => null),
        apiRequest<any>('/api/admin/billing').catch(() => null),
        apiRequest<any>('/api/admin/telegram/status').catch(() => null),
      ]);
      setStorage(st || null);
      setBilling(bl?.billing || bl?.data || bl || null);
      const tgData = tg?.data || tg;
      setTelegram(tgData || null);
      if (tgData?.chatId) setChatId(String(tgData.chatId));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function runCleanup(path: string, label: string) {
    try {
      const cutoff = new Date(Date.now() - 185 * 24 * 60 * 60 * 1000).toISOString();
      await apiRequest(path, { method: 'POST', body: JSON.stringify({ days: 20, beforeDate: cutoff }) });
      onNotify(`${label} completed`);
      loadAll();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : `${label} failed`, 'error');
    }
  }

  async function handlePayBilling() {
    try {
      const res = await apiRequest<any>('/api/admin/billing/pay', { method: 'POST', body: JSON.stringify({}) });
      const url = res?.paymentUrl || res?.data?.paymentUrl;
      if (url) window.open(url, '_blank', 'noopener,noreferrer');
      else onNotify(res?.message || 'Billing link generated');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Billing payment failed', 'error');
    }
  }

  async function handleSaveTelegram(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/telegram/setup', {
        method: 'POST',
        body: JSON.stringify({ botToken: botToken.trim(), chatId: chatId.trim() }),
      });
      onNotify('Telegram bot saved');
      loadAll();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Telegram setup failed', 'error');
    }
  }

  async function handleTestTelegram() {
    try {
      await apiRequest('/api/admin/telegram/test', { method: 'POST', body: JSON.stringify({}) });
      onNotify('Test message sent to Telegram');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Telegram test failed', 'error');
    }
  }

  const dbSizeMb = storage?.stats?.dbSize ? (Number(storage.stats.dbSize) / (1024 * 1024)).toFixed(2) : '0.00';
  const totalPayable = Number(
    billing?.totalPayable ?? billing?.totalDue ?? billing?.monthlyFee ?? billing?.baseMonthlyAmount ?? billing?.monthlyAmount ?? 0
  );
  const basePlan = Number(billing?.baseMonthlyAmount ?? billing?.monthlyPlanAmount ?? billing?.monthlyFee ?? 0);
  const kycCount = Number(billing?.aadhaarKycCount ?? billing?.kycCount ?? 0);
  const kycCost = Number(billing?.aadhaarKycTotalCost ?? billing?.kycTotalCost ?? 0);

  return (
    <div className="space-y-5 text-xs">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-extrabold">Platform Monthly Billing, Storage &amp; Telegram Bot</h2>
        <button type="button" onClick={loadAll} className="h-9 px-3 rounded-lg bg-slate-900 dark:bg-slate-700 text-white font-bold flex items-center gap-1 cursor-pointer">
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Monthly Billing */}
      <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex items-center justify-between">
          <div className="font-extrabold text-sm flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-teal-600" />
            <span>Platform Monthly Bill ({billing?.tenantName || billing?.domain || 'Tenant'})</span>
          </div>
          <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
            String(billing?.billingStatus || '').toUpperCase() === 'PAID'
              ? 'bg-emerald-100 text-emerald-700'
              : 'bg-amber-100 text-amber-800'
          }`}>
            {billing?.billingStatus || 'ACTIVE'}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800">
          <div>
            <div className="text-slate-500">Monthly Plan</div>
            <div className="text-sm font-extrabold">{formatCurrency(basePlan)}</div>
          </div>
          <div>
            <div className="text-slate-500">Aadhaar KYC ({kycCount})</div>
            <div className="text-sm font-extrabold">{formatCurrency(kycCost)}</div>
          </div>
          <div>
            <div className="text-slate-500">Total Payable</div>
            <div className="text-sm font-extrabold text-teal-700 dark:text-teal-400">{formatCurrency(totalPayable)}</div>
          </div>
          <div>
            <div className="text-slate-500">Next Due Date</div>
            <div className="text-sm font-extrabold">{billing?.nextDueDate ? String(billing.nextDueDate).slice(0, 10) : '—'}</div>
          </div>
        </div>

        {Array.isArray(billing?.orders) && billing.orders.length > 0 && (
          <div className="space-y-1.5">
            <div className="font-bold text-slate-500">Recent Billing Invoices</div>
            {billing.orders.slice(0, 5).map((o: any, idx: number) => (
              <div key={o._id || idx} className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 flex justify-between items-center">
                <span>{o.client_txn_id || o.order_id} • {formatDateTime(o.createdAt)}</span>
                <span className="font-bold">{formatCurrency(Number(o.amount || 0))} ({o.status})</span>
              </div>
            ))}
          </div>
        )}

        <button type="button" onClick={handlePayBilling} className="px-4 py-2 rounded-lg bg-teal-700 text-white font-bold cursor-pointer">
          Pay Monthly Bill Online
        </button>
      </div>

      {/* Storage */}
      <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
        <div className="font-extrabold text-sm flex items-center gap-2">
          <Database className="w-4 h-4 text-teal-600" />
          <span>Database &amp; Storage Cleanup</span>
        </div>
        {storage && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-slate-600 dark:text-slate-300">
            <div>DB Size: <strong>{dbSizeMb} MB</strong></div>
            <div>Completed Battles: <strong>{storage.counts?.completedBattles ?? 0}</strong></div>
            <div>Completed Deposits: <strong>{storage.counts?.completedDeposits ?? 0}</strong></div>
            <div>Completed Withdrawals: <strong>{storage.counts?.completedWithdrawals ?? 0}</strong></div>
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => runCleanup('/api/admin/storage/clean-20-days', '20-Day Cleanup')} className="px-3 py-1.5 rounded-lg bg-amber-600 text-white font-bold flex items-center gap-1 cursor-pointer">
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clean &gt;20 Days History</span>
          </button>
          <button type="button" onClick={() => runCleanup('/api/admin/storage/delete-deposits', 'Old Deposits Archive')} className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 font-bold cursor-pointer">
            Archive Old Deposits
          </button>
          <button type="button" onClick={() => runCleanup('/api/admin/storage/delete-battles', 'Old Battles Cleanup')} className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 font-bold cursor-pointer">
            Clean Old Battles
          </button>
          <button type="button" onClick={() => runCleanup('/api/admin/storage/delete-withdrawals', 'Old Withdrawals Archive')} className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 font-bold cursor-pointer">
            Archive Old Withdrawals
          </button>
        </div>
      </div>

      {/* Telegram Bot */}
      <form onSubmit={handleSaveTelegram} className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
        <div className="font-extrabold text-sm flex items-center gap-2">
          <Bot className="w-4 h-4 text-teal-600" />
          <span>Telegram Alert Bot ({telegram?.enabled || telegram?.connected ? 'Connected' : 'Not Connected'})</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            value={botToken}
            onChange={(e) => setBotToken(e.target.value)}
            placeholder="Bot Token (from @BotFather)"
            className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
          />
          <input
            type="text"
            value={chatId}
            onChange={(e) => setChatId(e.target.value)}
            placeholder="Admin Chat / Group ID"
            className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
          />
        </div>
        <div className="flex gap-2">
          <button type="submit" className="px-4 py-2 rounded-lg bg-teal-700 text-white font-bold cursor-pointer">Save Bot</button>
          <button type="button" onClick={handleTestTelegram} className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 font-bold cursor-pointer">Send Test</button>
        </div>
      </form>
    </div>
  );
}

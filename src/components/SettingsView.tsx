import React, { useEffect, useState } from 'react';
import { Globe, RefreshCw, Save } from 'lucide-react';
import { apiRequest } from '../services/api';
import type { Lang } from '../utils/i18n';

interface SettingsViewProps {
  role: string;
  lang: Lang;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function SettingsView({ onNotify }: SettingsViewProps) {
  const [form, setForm] = useState<any>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [outboundIp, setOutboundIp] = useState('');

  async function load() {
    setLoading(true);
    try {
      const res = await apiRequest<any>('/api/admin/settings');
      setForm(res?.data || res?.settings || res || {});
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to load settings', 'error');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest('/api/admin/settings/update', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      onNotify('Settings saved successfully');
      load();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to save settings', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function checkOutboundIp() {
    try {
      const res = await apiRequest<any>('/api/admin/settings/outbound-ip');
      setOutboundIp(res?.ip || res?.outboundIp || JSON.stringify(res));
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to get outbound IP', 'error');
    }
  }

  const setField = (k: string, v: any) => setForm((prev: any) => ({ ...prev, [k]: v }));

  if (loading && !form.key) {
    return <div className="p-8 text-center text-sm text-slate-500">Loading settings...</div>;
  }

  return (
    <form onSubmit={handleSave} className="space-y-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-extrabold">Platform Settings &amp; Payment Gateways</h2>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={checkOutboundIp}
            className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>{outboundIp ? `IP: ${outboundIp}` : 'Check Outbound IP'}</span>
          </button>
          <button
            type="button"
            onClick={load}
            className="h-9 px-3 rounded-lg bg-slate-900 dark:bg-slate-700 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs">
        <div>
          <label className="block font-bold mb-1">Site Title</label>
          <input value={form.siteTitle || ''} onChange={(e) => setField('siteTitle', e.target.value)} className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" />
        </div>
        <div>
          <label className="block font-bold mb-1">WhatsApp Support Number</label>
          <input value={form.supportWhatsapp || form.whatsappNumber || ''} onChange={(e) => { setField('supportWhatsapp', e.target.value); setField('whatsappNumber', e.target.value); }} className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" />
        </div>
        <div>
          <label className="block font-bold mb-1">Telegram Link</label>
          <input value={form.telegramLink || ''} onChange={(e) => setField('telegramLink', e.target.value)} className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" />
        </div>
        <div>
          <label className="block font-bold mb-1">Top Marquee Text</label>
          <input value={form.customTopMessage || ''} onChange={(e) => setField('customTopMessage', e.target.value)} className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" />
        </div>
        <div className="md:col-span-2">
          <label className="block font-bold mb-1">Home Notice / Alert Message</label>
          <input value={form.setAlertMessage || ''} onChange={(e) => setField('setAlertMessage', e.target.value)} className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" />
        </div>
        <div>
          <label className="block font-bold mb-1">Deposit Notice</label>
          <input value={form.depositNotice || ''} onChange={(e) => setField('depositNotice', e.target.value)} className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" />
        </div>
        <div>
          <label className="block font-bold mb-1">Withdrawal Notice</label>
          <input value={form.withdrawalNotice || ''} onChange={(e) => setField('withdrawalNotice', e.target.value)} className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" />
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs">
        <div>
          <label className="block font-bold mb-1">Commission (%)</label>
          <input type="number" value={form.challengeCommission ?? 5} onChange={(e) => { setField('challengeCommission', Number(e.target.value)); setField('platformCommission', Number(e.target.value)); }} className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" />
        </div>
        <div>
          <label className="block font-bold mb-1">Referral (%)</label>
          <input type="number" value={form.referralCommission ?? 2} onChange={(e) => setField('referralCommission', Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" />
        </div>
        <div>
          <label className="block font-bold mb-1">Min Deposit</label>
          <input type="number" value={form.minDeposit ?? 50} onChange={(e) => setField('minDeposit', Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" />
        </div>
        <div>
          <label className="block font-bold mb-1">Max Deposit</label>
          <input type="number" value={form.maxDeposit ?? 50000} onChange={(e) => setField('maxDeposit', Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" />
        </div>
        <div>
          <label className="block font-bold mb-1">Min Withdrawal</label>
          <input type="number" value={form.minWithdrawal ?? 100} onChange={(e) => setField('minWithdrawal', Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" />
        </div>
        <div>
          <label className="block font-bold mb-1">Max Withdrawal</label>
          <input type="number" value={form.maxWithdrawal ?? 25000} onChange={(e) => setField('maxWithdrawal', Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" />
        </div>
        <div>
          <label className="block font-bold mb-1">Daily Withdraw Limit</label>
          <input type="number" value={form.dailyWithdrawalLimit ?? 3} onChange={(e) => setField('dailyWithdrawalLimit', Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" />
        </div>
        <div>
          <label className="block font-bold mb-1">Cooldown (Hours)</label>
          <input type="number" value={form.withdrawalCooldownHours ?? 2} onChange={(e) => setField('withdrawalCooldownHours', Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs">
        <div>
          <label className="block font-bold mb-1">Manual UPI ID</label>
          <input value={form.upiId || ''} onChange={(e) => setField('upiId', e.target.value)} className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" />
        </div>
        <div>
          <label className="block font-bold mb-1">EKQR API Key</label>
          <input value={form.upiGatewayKey || ''} onChange={(e) => setField('upiGatewayKey', e.target.value)} className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" />
        </div>
        <div>
          <label className="block font-bold mb-1">IMB Pay User Token</label>
          <input value={form.imbPayUserToken || ''} onChange={(e) => setField('imbPayUserToken', e.target.value)} className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" />
        </div>
        <div>
          <label className="block font-bold mb-1">Maintenance Message</label>
          <input value={form.maintenanceMessage || ''} onChange={(e) => setField('maintenanceMessage', e.target.value)} className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" />
        </div>
        <div className="md:col-span-2 flex flex-wrap gap-4 pt-2">
          {[
            ['buyChips', 'Enable Deposits (Buy Chips)'],
            ['sellChips', 'Enable Withdrawals (Sell Chips)'],
            ['manualKycEnabled', 'Manual KYC Enabled'],
            ['maintenanceMode', 'Maintenance Mode'],
          ].map(([k, label]) => (
            <label key={k} className="inline-flex items-center gap-2 font-bold cursor-pointer">
              <input type="checkbox" checked={Boolean(form[k])} onChange={(e) => setField(k, e.target.checked)} />
              <span>{label}</span>
            </label>
          ))}
        </div>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="h-11 px-6 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-extrabold flex items-center gap-2 cursor-pointer"
      >
        <Save className="w-4 h-4" />
        <span>{saving ? 'Saving...' : 'Save Settings'}</span>
      </button>
    </form>
  );
}

import React, { useEffect, useState } from 'react';
import { Globe, RefreshCw, Save, Smartphone } from 'lucide-react';
import { apiRequest } from '../services/api';
import type { Lang } from '../utils/i18n';

interface SettingsViewProps {
  role: string;
  lang: Lang;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

const FESTIVE_THEMES = [
  'none', 'eid', 'diwali', 'holi', 'newyear', 'christmas', 'rakhi', 'navratri', 'ganesh', 'india', 'birthday',
];

export function SettingsView({ onNotify }: SettingsViewProps) {
  const [form, setForm] = useState<any>({});
  const [appVer, setAppVer] = useState<any>({ version: '1.0.0', forceUpdate: false, updateUrl: '', message: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingVer, setSavingVer] = useState(false);
  const [outboundIp, setOutboundIp] = useState('');

  async function load() {
    setLoading(true);
    try {
      const [res, verRes] = await Promise.all([
        apiRequest<any>('/api/admin/settings'),
        apiRequest<any>('/api/admin/app/version').catch(() => null),
      ]);
      setForm(res?.data || res?.settings || res || {});
      if (verRes) {
        const v = verRes?.data || verRes;
        setAppVer({
          version: v.version || '1.0.0',
          forceUpdate: Boolean(v.forceUpdate),
          updateUrl: v.updateUrl || v.apkUrl || '',
          message: v.message || '',
        });
      }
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

  async function handleSaveVersion() {
    setSavingVer(true);
    try {
      await apiRequest('/api/admin/app/version', {
        method: 'POST',
        body: JSON.stringify(appVer),
      });
      onNotify('App version config updated');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to update app version', 'error');
    } finally {
      setSavingVer(false);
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

  function togglePayIn(idx: number) {
    const list = Array.isArray(form.payIn) ? [...form.payIn] : [];
    if (!list[idx]) return;
    list[idx] = { ...list[idx], enabled: !list[idx].enabled };
    setField('payIn', list);
  }

  if (loading && !form.key) {
    return <div className="p-8 text-center text-sm text-slate-500">Loading settings...</div>;
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleSave} className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-extrabold">System Settings, Notices &amp; Gateways</h2>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={checkOutboundIp}
              className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{outboundIp ? `IP: ${outboundIp}` : 'Outbound IP'}</span>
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

        {/* Support & Branding */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs">
          <div className="md:col-span-2 font-extrabold text-sm text-teal-700 dark:text-teal-400">Support &amp; Branding</div>
          <div>
            <label className="block font-bold mb-1">WhatsApp Support Number</label>
            <input
              value={form.supportWhatsApp ?? form.wpSupport ?? ''}
              onChange={(e) => { setField('supportWhatsApp', e.target.value); setField('wpSupport', e.target.value); }}
              placeholder="919876543210"
              className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
            />
          </div>
          <div>
            <label className="block font-bold mb-1">Telegram Support Link</label>
            <input
              value={form.supportTelegram ?? form.tgSupport ?? ''}
              onChange={(e) => { setField('supportTelegram', e.target.value); setField('tgSupport', e.target.value); }}
              placeholder="https://t.me/yourchannel"
              className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
            />
          </div>
          <div>
            <label className="block font-bold mb-1">Header Logo URL</label>
            <input
              value={form.headerLogo || ''}
              onChange={(e) => setField('headerLogo', e.target.value)}
              className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
            />
          </div>
          <div>
            <label className="block font-bold mb-1">Game Card 1 Image URL</label>
            <input
              value={form.gameCard1 || ''}
              onChange={(e) => setField('gameCard1', e.target.value)}
              className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
            />
          </div>
          <div>
            <label className="block font-bold mb-1">Game Card 2 Image URL</label>
            <input
              value={form.gameCard2 || ''}
              onChange={(e) => setField('gameCard2', e.target.value)}
              className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
            />
          </div>
          <div>
            <label className="block font-bold mb-1">Festive Theme</label>
            <select
              value={form.festiveTheme || 'none'}
              onChange={(e) => setField('festiveTheme', e.target.value)}
              className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
            >
              {FESTIVE_THEMES.map((t) => (
                <option key={t} value={t}>{t.toUpperCase()}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Notices & Marquee */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs">
          <div className="md:col-span-2 font-extrabold text-sm text-teal-700 dark:text-teal-400">App Notices &amp; Marquee</div>
          <div>
            <label className="block font-bold mb-1">Top Marquee Text</label>
            <input
              value={form.customTopMessage || ''}
              onChange={(e) => setField('customTopMessage', e.target.value)}
              className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
            />
          </div>
          <div>
            <label className="block font-bold mb-1">Home Notice / Alert Message</label>
            <input
              value={form.setAlertMessage || ''}
              onChange={(e) => setField('setAlertMessage', e.target.value)}
              className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
            />
          </div>
          <div>
            <label className="block font-bold mb-1">Deposit Notice</label>
            <input
              value={form.depositNoticeText ?? form.depositNotice ?? form.DepositMsg ?? ''}
              onChange={(e) => { setField('depositNoticeText', e.target.value); setField('depositNotice', e.target.value); setField('DepositMsg', e.target.value); }}
              className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
            />
          </div>
          <div>
            <label className="block font-bold mb-1">Withdrawal Notice</label>
            <input
              value={form.withdrawNoticeText ?? form.withdrawalNotice ?? form.withdrawMsg ?? ''}
              onChange={(e) => { setField('withdrawNoticeText', e.target.value); setField('withdrawalNotice', e.target.value); setField('withdrawMsg', e.target.value); }}
              className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
            />
          </div>
          <div>
            <label className="block font-bold mb-1">Rules Notice</label>
            <input
              value={form.rulesNoticeText ?? form.rulesNotice ?? ''}
              onChange={(e) => { setField('rulesNoticeText', e.target.value); setField('rulesNotice', e.target.value); }}
              className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
            />
          </div>
          <div>
            <label className="block font-bold mb-1">Maintenance Message</label>
            <input
              value={form.maintenanceMessage || ''}
              onChange={(e) => setField('maintenanceMessage', e.target.value)}
              className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
            />
          </div>
        </div>

        {/* Limits & Commission */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs">
          <div className="col-span-2 sm:col-span-4 font-extrabold text-sm text-teal-700 dark:text-teal-400">Commission &amp; Limits</div>
          <div>
            <label className="block font-bold mb-1">Commission (%)</label>
            <input type="number" step="any" value={form.challengeCommission ?? form.platformCommission ?? 5} onChange={(e) => { setField('challengeCommission', Number(e.target.value)); setField('platformCommission', Number(e.target.value)); }} className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" />
          </div>
          <div>
            <label className="block font-bold mb-1">Referral (%)</label>
            <input type="number" step="any" value={form.referralCommission ?? 2} onChange={(e) => setField('referralCommission', Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" />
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

        {/* Gateways & Ludo King API */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs">
          <div className="md:col-span-2 font-extrabold text-sm text-teal-700 dark:text-teal-400">Payment Gateways &amp; Ludo King API</div>
          {Array.isArray(form.payIn) && form.payIn.length > 0 && (
            <div className="md:col-span-2 flex flex-wrap gap-3">
              {form.payIn.map((gw: any, idx: number) => (
                <label key={gw.id || gw.name || idx} className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 font-bold cursor-pointer">
                  <input type="checkbox" checked={Boolean(gw.enabled)} onChange={() => togglePayIn(idx)} />
                  <span>{gw.label || gw.name || gw.provider || `Gateway ${idx + 1}`}</span>
                </label>
              ))}
            </div>
          )}
          <div>
            <label className="block font-bold mb-1">EKQR API Key</label>
            <input value={form.upiGatewayKey || ''} onChange={(e) => setField('upiGatewayKey', e.target.value)} className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" />
          </div>
          <div>
            <label className="block font-bold mb-1">IMB Pay User Token</label>
            <input value={form.imbPayUserToken || ''} onChange={(e) => setField('imbPayUserToken', e.target.value)} className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" />
          </div>
          <div>
            <label className="block font-bold mb-1">Ludo King Result API URL</label>
            <input value={form.lkApiUrl || ''} onChange={(e) => setField('lkApiUrl', e.target.value)} className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" />
          </div>
          <div>
            <label className="block font-bold mb-1">Ludo King Result API Key</label>
            <input value={form.lkApiKey || ''} onChange={(e) => setField('lkApiKey', e.target.value)} className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" />
          </div>

          <div className="md:col-span-2 flex flex-wrap gap-4 pt-2 border-t border-slate-200 dark:border-slate-800">
            {[
              ['buyChips', 'Buy Chips (Deposits)'],
              ['sellChips', 'Sell Chips (Withdrawals)'],
              ['upiPayout', 'UPI Payout'],
              ['bankPayout', 'Bank Payout'],
              ['manualKycEnabled', 'Manual KYC'],
              ['isShowRunning', 'Show Running Battles'],
              ['playerPlaying', 'Allow Playing'],
              ['soundEffects', 'Sound Effects'],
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
          <span>{saving ? 'Saving...' : 'Save All Settings'}</span>
        </button>
      </form>

      {/* App Version Config */}
      <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3 text-xs">
        <div className="font-extrabold text-sm flex items-center gap-2 text-teal-700 dark:text-teal-400">
          <Smartphone className="w-4 h-4" />
          <span>App Version &amp; Force Update</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input value={appVer.version} onChange={(e) => setAppVer((v: any) => ({ ...v, version: e.target.value }))} placeholder="Version (e.g. 1.0.1)" className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" />
          <input value={appVer.updateUrl} onChange={(e) => setAppVer((v: any) => ({ ...v, updateUrl: e.target.value }))} placeholder="APK / Update URL" className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" />
          <input value={appVer.message} onChange={(e) => setAppVer((v: any) => ({ ...v, message: e.target.value }))} placeholder="Update Message" className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" />
        </div>
        <div className="flex items-center justify-between">
          <label className="inline-flex items-center gap-2 font-bold cursor-pointer">
            <input type="checkbox" checked={Boolean(appVer.forceUpdate)} onChange={(e) => setAppVer((v: any) => ({ ...v, forceUpdate: e.target.checked }))} />
            <span>Force Update</span>
          </label>
          <button type="button" disabled={savingVer} onClick={handleSaveVersion} className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-slate-700 text-white font-bold cursor-pointer">
            {savingVer ? 'Saving...' : 'Update Version'}
          </button>
        </div>
      </div>
    </div>
  );
}

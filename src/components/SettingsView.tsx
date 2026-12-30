import React, { useEffect, useState } from 'react';
import { apiRequest } from '../services/api';
import type { AdminRole, AppSettings } from '../types/admin';
import type { Lang } from '../utils/i18n';

interface SettingsViewProps {
  role: AdminRole;
  lang: Lang;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function SettingsView({ role, lang, onNotify }: SettingsViewProps) {
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [saving, setSaving] = useState(false);

  const isSuper = role === 'super_admin';

  async function load() {
    try {
      const sRes = await apiRequest<{ settings: AppSettings }>('/api/admin/settings');
      setSettings(sRes.settings);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to load settings', 'error');
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    try {
      const res = await apiRequest<{ settings: AppSettings }>('/api/admin/settings', {
        method: 'PATCH',
        body: JSON.stringify({
          defaultEntryFee: Number(settings.defaultEntryFee),
          matchCommissionPercent: Number(settings.matchCommissionPercent),
          minDeposit: Number(settings.minDeposit),
          maxDeposit: Number(settings.maxDeposit),
          minWithdrawal: Number(settings.minWithdrawal),
          maxWithdrawal: Number(settings.maxWithdrawal),
          referralBonusAmount: Number(settings.referralBonusAmount),
          loginBonusAmount: Number(settings.loginBonusAmount),
          dailyLeaderboardPool: Number(settings.dailyLeaderboardPool),
          maintenanceMode: settings.maintenanceMode,
          maintenanceMessage: settings.maintenanceMessage,
          appVersion: settings.appVersion,
          minSupportedVersion: settings.minSupportedVersion,
          supportEmail: settings.supportEmail,
          supportPhone: settings.supportPhone,
          summary: 'Updated from simple settings screen',
        }),
      });
      setSettings(res.settings);
      onNotify(lang === 'hi' ? 'सेटिंग्स सेव हो गईं!' : 'Settings saved!');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to save', 'error');
    } finally {
      setSaving(false);
    }
  }

  if (!settings) {
    return (
      <div className="p-10 text-center text-base font-bold text-slate-500">
        {lang === 'hi' ? 'लोड हो रहा है...' : 'Loading...'}
      </div>
    );
  }

  const fields: { key: 'matchCommissionPercent' | 'defaultEntryFee' | 'minDeposit' | 'maxDeposit' | 'minWithdrawal' | 'maxWithdrawal'; en: string; hi: string }[] = [
    { key: 'matchCommissionPercent', en: 'Commission (%)', hi: 'कमीशन (%)' },
    { key: 'defaultEntryFee', en: 'Default Game Fee (₹)', hi: 'शुरुआती गेम फीस (₹)' },
    { key: 'minDeposit', en: 'Minimum Deposit (₹)', hi: 'कम से कम जमा (₹)' },
    { key: 'maxDeposit', en: 'Maximum Deposit (₹)', hi: 'ज़्यादा से ज़्यादा जमा (₹)' },
    { key: 'minWithdrawal', en: 'Minimum Withdraw (₹)', hi: 'कम से कम निकासी (₹)' },
    { key: 'maxWithdrawal', en: 'Maximum Withdraw (₹)', hi: 'ज़्यादा से ज़्यादा निकासी (₹)' },
  ];

  return (
    <form onSubmit={handleSave} className="space-y-3 sm:space-y-5 max-w-3xl">
      <div className="p-4 sm:p-6 rounded-xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3.5">
        <h2 className="text-base sm:text-xl font-extrabold text-slate-900 dark:text-slate-100">
          {lang === 'hi' ? 'गेम और पैसे की लिमिट' : 'Game & Money Limits'}
        </h2>

        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          {fields.map((f) => (
            <div key={f.key}>
              <label className="block text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-300 mb-1 truncate">
                {lang === 'hi' ? f.hi : f.en}
              </label>
              <input
                type="number"
                disabled={!isSuper}
                value={settings[f.key]}
                onChange={(e) => setSettings({ ...settings, [f.key]: Number(e.target.value) })}
                className="w-full min-h-[44px] sm:min-h-[48px] px-3 text-base sm:text-xl font-extrabold tabular-nums rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 disabled:bg-slate-100 dark:disabled:bg-slate-800"
              />
            </div>
          ))}
        </div>
      </div>

      <div className="p-4 sm:p-6 rounded-xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
        <h2 className="text-base sm:text-xl font-extrabold text-slate-900 dark:text-slate-100">
          {lang === 'hi' ? 'हेल्पलाइन नंबर' : 'Support Phone'}
        </h2>
        <input
          disabled={!isSuper}
          value={settings.supportPhone}
          onChange={(e) => setSettings({ ...settings, supportPhone: e.target.value })}
          className="w-full min-h-[44px] sm:min-h-[48px] px-3.5 text-base font-mono font-bold rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
        />

        <label className="flex items-center gap-2.5 pt-1 cursor-pointer">
          <input
            type="checkbox"
            disabled={!isSuper}
            checked={settings.maintenanceMode}
            onChange={(e) => setSettings({ ...settings, maintenanceMode: e.target.checked })}
            className="w-5 h-5 accent-teal-700 cursor-pointer shrink-0"
          />
          <span className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
            {lang === 'hi' ? 'ऐप बंद रखें (Maintenance Mode)' : 'Pause App (Maintenance Mode)'}
          </span>
        </label>
      </div>

      {isSuper && (
        <button
          type="submit"
          disabled={saving}
          className="w-full sm:w-auto min-h-[48px] px-8 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm sm:text-base font-extrabold cursor-pointer disabled:opacity-60"
        >
          {saving
            ? lang === 'hi'
              ? 'सेव हो रहा है...'
              : 'Saving...'
            : lang === 'hi'
              ? 'सेटिंग्स सेव करें'
              : 'Save Settings'}
        </button>
      )}
    </form>
  );
}

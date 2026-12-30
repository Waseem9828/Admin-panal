import React, { useEffect, useState } from 'react';
import { apiRequest } from '../services/api';
import type { AdminRole, LeaderboardEntry, RewardDistribution } from '../types/admin';
import { canPerform, formatCurrency, formatDateTime } from '../utils/format';
import { Dialog } from './Dialog';
import { StatusText } from './StatusText';

interface LeaderboardViewProps {
  role: AdminRole;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function LeaderboardView({ role, onNotify }: LeaderboardViewProps) {
  const [period, setPeriod] = useState<'daily' | 'weekly' | 'monthly' | 'global'>('global');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [distributions, setDistributions] = useState<RewardDistribution[]>([]);
  const [config, setConfig] = useState({
    dailyLeaderboardPool: 1000,
    loginBonusAmount: 25,
    referralBonusAmount: 150,
    referralTrigger: 'first_match',
  });
  const [loading, setLoading] = useState(true);
  const [grantTarget, setGrantTarget] = useState<LeaderboardEntry | null>(null);
  const [grantAmount, setGrantAmount] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const canWrite = canPerform(role, 'leaderboard:write');

  async function load(p = period) {
    setLoading(true);
    try {
      const res = await apiRequest<{
        entries: LeaderboardEntry[];
        distributions: RewardDistribution[];
        config: typeof config;
      }>(`/api/admin/leaderboard?period=${p}`);
      setEntries(res.entries);
      setDistributions(res.distributions);
      setConfig(res.config);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to load leaderboard', 'error');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load(period);
  }, [period]);

  async function handleGrant(e: React.FormEvent) {
    e.preventDefault();
    if (!grantTarget) return;
    setSubmitting(true);
    try {
      await apiRequest('/api/admin/leaderboard/distribute', {
        method: 'POST',
        body: JSON.stringify({
          userId: grantTarget.userId,
          amount: Number(grantAmount),
          category: 'Leaderboard',
          period: `${period.toUpperCase()}-2026`,
          bucket: 'reward',
        }),
      });
      onNotify(`Credited ${formatCurrency(Number(grantAmount))} reward to ${grantTarget.userName}.`);
      setGrantTarget(null);
      await load(period);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Distribution failed', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Leaderboard &amp; Rewards
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Rankings across periods and gameplay-only reward distributions.
          </p>
        </div>
        <div className="flex items-center p-0.5 rounded-lg bg-slate-200/70 dark:bg-slate-800 self-start overflow-x-auto no-scrollbar max-w-full">
          {(['daily', 'weekly', 'monthly', 'global'] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPeriod(p)}
              className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-md capitalize cursor-pointer whitespace-nowrap shrink-0 ${
                period === p
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* Reward Configuration Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-slate-200 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden text-xs">
        <div className="p-3 sm:p-4 bg-white dark:bg-slate-900">
          <div className="text-[11px] sm:text-xs text-slate-500">Daily Reward Pool</div>
          <div className="mt-1 font-mono tabular-nums text-[15px] sm:text-lg font-semibold truncate">{formatCurrency(config.dailyLeaderboardPool)}</div>
        </div>
        <div className="p-3 sm:p-4 bg-white dark:bg-slate-900">
          <div className="text-[11px] sm:text-xs text-slate-500">Daily Login Bonus</div>
          <div className="mt-1 font-mono tabular-nums text-[15px] sm:text-lg font-semibold truncate">{formatCurrency(config.loginBonusAmount)}</div>
        </div>
        <div className="p-3 sm:p-4 bg-white dark:bg-slate-900">
          <div className="text-[11px] sm:text-xs text-slate-500">Referral Bonus</div>
          <div className="mt-1 font-mono tabular-nums text-[15px] sm:text-lg font-semibold truncate">{formatCurrency(config.referralBonusAmount)}</div>
        </div>
        <div className="p-3 sm:p-4 bg-white dark:bg-slate-900">
          <div className="text-[11px] sm:text-xs text-slate-500">Referral Trigger</div>
          <div className="mt-1 text-sm sm:text-base font-semibold capitalize truncate">{config.referralTrigger.replace(/_/g, ' ')}</div>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 text-sm font-semibold">
            {period.charAt(0).toUpperCase() + period.slice(1)} Rankings
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-slate-500">
                  <th className="px-4 py-2.5 font-medium">Rank</th>
                  <th className="px-4 py-2.5 font-medium">Player</th>
                  <th className="px-4 py-2.5 font-medium text-right">Wins / Played</th>
                  <th className="px-4 py-2.5 font-medium text-right">Win Rate</th>
                  <th className="px-4 py-2.5 font-medium text-right">Winnings</th>
                  <th className="px-4 py-2.5 font-medium text-right">Reward</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {loading ? (
                  <tr><td colSpan={6} className="py-8 text-center text-slate-500">Loading rankings...</td></tr>
                ) : (
                  entries.map((e) => (
                    <tr key={`${e.period}-${e.userId}`} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3 font-mono font-semibold text-slate-900 dark:text-slate-100">#{e.rank}</td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-900 dark:text-slate-100">{e.userName}</div>
                        <div className="font-mono text-[11px] text-slate-500">{e.userId}</div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">{e.wins} / {e.matchesPlayed}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">{e.winRate.toFixed(1)}%</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums font-medium">{formatCurrency(e.totalWinnings)}</td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        {canWrite ? (
                          <button
                            type="button"
                            onClick={() => {
                              setGrantAmount(String(e.rewardEligible));
                              setGrantTarget(e);
                            }}
                            className="text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
                          >
                            Grant {formatCurrency(e.rewardEligible)}
                          </button>
                        ) : (
                          <span className="font-mono text-slate-500">{formatCurrency(e.rewardEligible)}</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 text-sm font-semibold">
            Reward Distribution History
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {distributions.map((d) => (
              <div key={d.id} className="px-4 py-3 flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <div className="font-medium text-slate-900 dark:text-slate-100 truncate">{d.userName}</div>
                  <div className="text-[11px] text-slate-500 truncate">
                    {d.category} · {d.period} · {d.walletBucket} bucket
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-mono tabular-nums font-semibold text-emerald-700 dark:text-emerald-400">
                    +{formatCurrency(d.amount)}
                  </div>
                  <div className="text-[10px] font-mono text-slate-400">
                    <StatusText status={d.status} /> · {formatDateTime(d.distributedAt)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <Dialog
        open={Boolean(grantTarget)}
        onClose={() => setGrantTarget(null)}
        title="Distribute Leaderboard Reward"
        subtitle={grantTarget ? `Credit Reward wallet (gameplay-only) for ${grantTarget.userName}` : ''}
        size="sm"
      >
        <form onSubmit={handleGrant} className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1">Reward Amount (INR)</label>
            <input
              type="number"
              min="1"
              step="1"
              required
              value={grantAmount}
              onChange={(e) => setGrantAmount(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setGrantTarget(null)} className="px-3.5 py-2 text-xs border border-slate-300 dark:border-slate-700 rounded-lg cursor-pointer">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="px-4 py-2 text-xs font-semibold bg-teal-700 hover:bg-teal-800 text-white rounded-lg cursor-pointer">
              {submitting ? 'Crediting...' : 'Credit reward'}
            </button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}

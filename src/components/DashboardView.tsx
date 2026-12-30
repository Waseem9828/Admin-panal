import React, { useEffect, useState } from 'react';
import {
  ArrowDownToLine,
  ArrowRight,
  ArrowUpFromLine,
  BadgeCheck,
  Dices,
  IndianRupee,
  RefreshCw,
  ShieldAlert,
  Users,
  Wallet,
} from 'lucide-react';
import { apiRequest } from '../services/api';
import type { NavModuleId } from '../types/admin';
import { formatCurrency } from '../utils/format';
import type { Lang } from '../utils/i18n';

interface DashboardViewProps {
  onNavigate: (module: NavModuleId) => void;
  lang: Lang;
}

export function DashboardView({ onNavigate, lang }: DashboardViewProps) {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadOverview(force = false) {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<any>(`/api/admin/dashboard${force ? '?force=true' : ''}`);
      setStats(res?.data || res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOverview(false);
  }, []);

  if (error) {
    return (
      <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-sm font-bold text-red-700 dark:text-red-300">
        {error}
      </div>
    );
  }

  const pendingWithdrawalsCount = Number(stats?.pendingWithdrawalsCount ?? stats?.pendingWithdrawals ?? 0);
  const pendingWithdrawalsAmount = Number(stats?.pendingWithdrawalsAmount ?? 0);
  const pendingDepositsCount = Number(stats?.pendingDepositsCount ?? stats?.pendingDeposits ?? 0);
  const pendingKycCount = Number(stats?.pendingKycCount ?? stats?.pendingKyc ?? 0);
  const totalDeposits = Number(stats?.totalDeposits ?? stats?.totalDepositAmount ?? 0);
  const todayDeposits = Number(stats?.todayDeposits ?? stats?.todayDepositAmount ?? 0);
  const totalWithdrawals = Number(stats?.totalWithdrawals ?? stats?.totalWithdrawalAmount ?? 0);
  const todayWithdrawals = Number(stats?.todayWithdrawals ?? stats?.todayWithdrawalAmount ?? 0);
  const totalUsers = Number(stats?.totalUsers ?? stats?.usersCount ?? 0);
  const todayUsers = Number(stats?.todayUsers ?? 0);
  const liveMatches = Number(stats?.liveMatches ?? stats?.runningBattles ?? stats?.runningGames ?? 0);
  const holdMatches = Number(stats?.holdMatches ?? stats?.holdBattles ?? stats?.holdGames ?? 0);
  const totalCommission = Number(stats?.totalCommission ?? stats?.platformRevenue ?? stats?.commissionEarned ?? 0);
  const todayCommission = Number(stats?.todayCommission ?? 0);
  const totalWalletBalance = Number(stats?.totalWalletBalance ?? stats?.totalUserBalance ?? 0);

  return (
    <div className="space-y-3 sm:space-y-5">
      <div className="flex items-center justify-between gap-2 px-0.5">
        <p className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-400 truncate">
          {lang === 'hi' ? 'लाइव ऐप स्टेटस और हिसाब' : 'Live Platform Summary'}
        </p>
        <button
          type="button"
          onClick={() => loadOverview(true)}
          className="min-h-[36px] inline-flex items-center gap-1.5 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer shrink-0 whitespace-nowrap"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>{lang === 'hi' ? 'ताज़ा करें' : 'Refresh'}</span>
        </button>
      </div>

      {loading && !stats ? (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-24 sm:h-28 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 sm:gap-4">
            <button
              type="button"
              onClick={() => onNavigate('withdrawals')}
              className="text-left p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 hover:bg-amber-100/70 dark:hover:bg-amber-950/50 transition-colors cursor-pointer flex items-center justify-between gap-3"
            >
              <div>
                <div className="flex items-center gap-1.5 text-amber-800 dark:text-amber-300 text-xs font-bold">
                  <ArrowUpFromLine className="w-4 h-4" />
                  <span>{lang === 'hi' ? 'बाकी निकासी' : 'Pending Withdrawals'}</span>
                </div>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="text-2xl font-extrabold tabular-nums">{pendingWithdrawalsCount}</span>
                  {pendingWithdrawalsAmount > 0 && (
                    <span className="text-sm font-bold text-amber-800 dark:text-amber-300">
                      {formatCurrency(pendingWithdrawalsAmount)}
                    </span>
                  )}
                </div>
              </div>
              <ArrowRight className="w-5 h-5 text-amber-700 dark:text-amber-400 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('deposits')}
              className="text-left p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-300 dark:border-emerald-800 hover:bg-emerald-100/70 dark:hover:bg-emerald-950/50 transition-colors cursor-pointer flex items-center justify-between gap-3"
            >
              <div>
                <div className="flex items-center gap-1.5 text-emerald-800 dark:text-emerald-300 text-xs font-bold">
                  <ArrowDownToLine className="w-4 h-4" />
                  <span>{lang === 'hi' ? 'बाकी जमा' : 'Pending Deposits'}</span>
                </div>
                <div className="mt-1 text-2xl font-extrabold tabular-nums">{pendingDepositsCount}</div>
              </div>
              <ArrowRight className="w-5 h-5 text-emerald-700 dark:text-emerald-400 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('kyc')}
              className="text-left p-4 rounded-xl bg-blue-50 dark:bg-blue-950/30 border border-blue-300 dark:border-blue-800 hover:bg-blue-100/70 dark:hover:bg-blue-950/50 transition-colors cursor-pointer flex items-center justify-between gap-3"
            >
              <div>
                <div className="flex items-center gap-1.5 text-blue-800 dark:text-blue-300 text-xs font-bold">
                  <BadgeCheck className="w-4 h-4" />
                  <span>{lang === 'hi' ? 'बाकी KYC' : 'Pending KYC'}</span>
                </div>
                <div className="mt-1 text-2xl font-extrabold tabular-nums">{pendingKycCount}</div>
              </div>
              <ArrowRight className="w-5 h-5 text-blue-700 dark:text-blue-400 shrink-0" />
            </button>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-4">
            <button
              type="button"
              onClick={() => onNavigate('deposits')}
              className="text-left p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-teal-500 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 text-xs font-bold">
                <ArrowDownToLine className="w-4 h-4" />
                <span>{lang === 'hi' ? 'कुल जमा' : 'Total Deposits'}</span>
              </div>
              <div className="mt-1.5 text-xl sm:text-2xl font-extrabold tabular-nums truncate">
                {formatCurrency(totalDeposits)}
              </div>
              <div className="mt-1 text-xs font-semibold text-slate-500">
                Today: {formatCurrency(todayDeposits)}
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('withdrawals')}
              className="text-left p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-teal-500 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-1.5 text-rose-700 dark:text-rose-400 text-xs font-bold">
                <ArrowUpFromLine className="w-4 h-4" />
                <span>{lang === 'hi' ? 'कुल निकासी' : 'Total Withdrawals'}</span>
              </div>
              <div className="mt-1.5 text-xl sm:text-2xl font-extrabold tabular-nums truncate">
                {formatCurrency(totalWithdrawals)}
              </div>
              <div className="mt-1 text-xs font-semibold text-slate-500">
                Today: {formatCurrency(todayWithdrawals)}
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('users')}
              className="text-left p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-teal-500 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-1.5 text-sky-700 dark:text-sky-400 text-xs font-bold">
                <Users className="w-4 h-4" />
                <span>{lang === 'hi' ? 'कुल खिलाड़ी' : 'Total Players'}</span>
              </div>
              <div className="mt-1.5 text-xl sm:text-2xl font-extrabold tabular-nums">{totalUsers}</div>
              <div className="mt-1 text-xs font-semibold text-slate-500">Today: +{todayUsers}</div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('matches')}
              className="text-left p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-teal-500 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-1.5 text-violet-700 dark:text-violet-400 text-xs font-bold">
                <Dices className="w-4 h-4" />
                <span>{lang === 'hi' ? 'लाइव व होल्ड मैच' : 'Live & Hold Matches'}</span>
              </div>
              <div className="mt-1.5 text-xl sm:text-2xl font-extrabold tabular-nums">
                {liveMatches} Live / {holdMatches} Hold
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="text-left p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-teal-500 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-1.5 text-teal-700 dark:text-teal-400 text-xs font-bold">
                <IndianRupee className="w-4 h-4" />
                <span>{lang === 'hi' ? 'कमीशन कमाई' : 'Commission Earned'}</span>
              </div>
              <div className="mt-1.5 text-xl sm:text-2xl font-extrabold tabular-nums truncate">
                {formatCurrency(totalCommission)}
              </div>
              <div className="mt-1 text-xs font-semibold text-slate-500">
                Today: {formatCurrency(todayCommission)}
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('security')}
              className="text-left p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-teal-500 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300 text-xs font-bold">
                <Wallet className="w-4 h-4" />
                <span>{lang === 'hi' ? 'यूज़र वॉलेट बैलेंस' : 'Users Wallet Total'}</span>
              </div>
              <div className="mt-1.5 text-xl sm:text-2xl font-extrabold tabular-nums truncate">
                {formatCurrency(totalWalletBalance)}
              </div>
              <div className="mt-1 flex items-center gap-1 text-xs font-semibold text-slate-500">
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>{lang === 'hi' ? 'डिवाइस व एडमिन सुरक्षा' : 'Devices & Staff Security'}</span>
              </div>
            </button>
          </div>
        </>
      )}
    </div>
  );
}

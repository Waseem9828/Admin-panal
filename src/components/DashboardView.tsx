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

  const pendingWithdrawalsCount = Number(stats?.pendingWithdrawals ?? stats?.transactions?.pendingPayout?.totalCount ?? 0);
  const pendingWithdrawalsAmount = Number(stats?.transactions?.pendingPayout?.totalAmount ?? 0);
  const pendingDepositsCount = Number(stats?.pendingDeposits ?? stats?.transactions?.pendingDeposit?.totalCount ?? 0);
  const pendingDepositsAmount = Number(stats?.transactions?.pendingDeposit?.totalAmount ?? 0);
  const pendingKycCount = Number(stats?.pendingKyc ?? stats?.users?.pendingKyc ?? 0);
  const totalDeposits = Number(stats?.totalApprovedDepositsAmount ?? stats?.transactions?.successDeposits?.totalAmount ?? 0);
  const totalDepositsCount = Number(stats?.transactions?.successDeposits?.totalCount ?? 0);
  const totalWithdrawals = Number(stats?.totalApprovedWithdrawalsAmount ?? stats?.transactions?.successPayout?.totalAmount ?? 0);
  const totalWithdrawalsCount = Number(stats?.transactions?.successPayout?.totalCount ?? 0);
  const totalUsers = Number(stats?.totalUsers ?? stats?.users?.totalCount ?? 0);
  const liveMatches = Number(stats?.activeBattles ?? stats?.challenges?.playingCount?.[0]?.totalCount ?? 0);
  const holdMatches = Number(stats?.disputedBattles ?? stats?.challenges?.holdCount?.[0]?.count ?? 0);
  const completedMatches = Number(stats?.completedBattles ?? stats?.challenges?.resolved?.[0]?.totalCount ?? 0);
  const totalCommission = Number(stats?.challenges?.commissionCount?.[0]?.totalSum ?? 0);
  const totalWalletBalance = Number(stats?.totalWalletBalance ?? stats?.users?.totalSum ?? 0);
  const totalBonus = Number(stats?.accounts?.totalAmountBonus ?? 0);
  const totalPenalty = Number(stats?.accounts?.totalAmountPenalty ?? 0);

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
                  <span className="text-sm font-bold text-amber-800 dark:text-amber-300">
                    {formatCurrency(pendingWithdrawalsAmount)}
                  </span>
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
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="text-2xl font-extrabold tabular-nums">{pendingDepositsCount}</span>
                  <span className="text-sm font-bold text-emerald-800 dark:text-emerald-300">
                    {formatCurrency(pendingDepositsAmount)}
                  </span>
                </div>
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
                <span>{lang === 'hi' ? 'कुल पास जमा' : 'Approved Deposits'}</span>
              </div>
              <div className="mt-1.5 text-xl sm:text-2xl font-extrabold tabular-nums truncate">
                {formatCurrency(totalDeposits)}
              </div>
              <div className="mt-1 text-xs font-semibold text-slate-500">{totalDepositsCount} deposits</div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('withdrawals')}
              className="text-left p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-teal-500 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-1.5 text-rose-700 dark:text-rose-400 text-xs font-bold">
                <ArrowUpFromLine className="w-4 h-4" />
                <span>{lang === 'hi' ? 'कुल पास निकासी' : 'Approved Withdrawals'}</span>
              </div>
              <div className="mt-1.5 text-xl sm:text-2xl font-extrabold tabular-nums truncate">
                {formatCurrency(totalWithdrawals)}
              </div>
              <div className="mt-1 text-xs font-semibold text-slate-500">{totalWithdrawalsCount} payouts</div>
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
              <div className="mt-1 text-xs font-semibold text-slate-500">
                Verified KYC: {Number(stats?.verifiedKyc ?? 0)}
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('matches')}
              className="text-left p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-teal-500 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-1.5 text-violet-700 dark:text-violet-400 text-xs font-bold">
                <Dices className="w-4 h-4" />
                <span>{lang === 'hi' ? 'मैच स्टेटस' : 'Battles Status'}</span>
              </div>
              <div className="mt-1.5 text-xl sm:text-2xl font-extrabold tabular-nums">
                {liveMatches} Live / {holdMatches} Hold
              </div>
              <div className="mt-1 text-xs font-semibold text-slate-500">Completed: {completedMatches}</div>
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
                Bonus: {formatCurrency(totalBonus)} | Penalty: {formatCurrency(totalPenalty)}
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

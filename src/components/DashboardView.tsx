import React, { useEffect, useState } from 'react';
import {
  ArrowDownToLine,
  ArrowRight,
  ArrowUpFromLine,
  Dices,
  IndianRupee,
  MessageSquare,
  RefreshCw,
  Users,
  Wallet,
} from 'lucide-react';
import { apiRequest } from '../services/api';
import type { DashboardOverview, NavModuleId } from '../types/admin';
import { formatCurrency } from '../utils/format';
import type { Lang } from '../utils/i18n';

interface DashboardViewProps {
  onNavigate: (module: NavModuleId) => void;
  lang: Lang;
}

export function DashboardView({ onNavigate, lang }: DashboardViewProps) {
  const [overview, setOverview] = useState<DashboardOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadOverview() {
    setLoading(true);
    setError('');
    try {
      const ov = await apiRequest<DashboardOverview>('/api/admin/dashboard/overview');
      setOverview(ov);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load data.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOverview();
  }, []);

  if (error) {
    return (
      <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-sm font-bold text-red-700 dark:text-red-300">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-3 sm:space-y-5">
      {/* Compact Header Strip */}
      <div className="flex items-center justify-between gap-2 px-0.5">
        <p className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-400 truncate">
          {lang === 'hi' ? 'आज का पूरा हिसाब' : "Today's Summary"}
        </p>
        <button
          type="button"
          onClick={loadOverview}
          className="min-h-[36px] inline-flex items-center gap-1.5 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer shrink-0 whitespace-nowrap"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>{lang === 'hi' ? 'ताज़ा करें' : 'Refresh'}</span>
        </button>
      </div>

      {loading && !overview ? (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-24 sm:h-28 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse" />
          ))}
        </div>
      ) : overview ? (
        <>
          {/* Urgent Action Banner — Fits compactly on mobile */}
          <button
            type="button"
            onClick={() => onNavigate('withdrawals')}
            className="w-full text-left p-3.5 sm:p-5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 hover:bg-amber-100/70 dark:hover:bg-amber-950/50 transition-colors cursor-pointer flex items-center justify-between gap-3"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-amber-800 dark:text-amber-300 text-xs sm:text-sm font-bold">
                <ArrowUpFromLine className="w-4 h-4 shrink-0" />
                <span className="truncate">{lang === 'hi' ? 'बाकी निकासी' : 'Pending Withdrawals'}</span>
              </div>
              <div className="mt-0.5 flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                <span className="text-2xl sm:text-4xl font-extrabold tabular-nums text-slate-900 dark:text-slate-100 leading-none">
                  {overview.pendingWithdrawalsCount}
                </span>
                <span className="text-lg sm:text-2xl font-extrabold tabular-nums text-amber-800 dark:text-amber-300 leading-none">
                  {formatCurrency(overview.pendingWithdrawalsAmount)}
                </span>
              </div>
            </div>
            <div className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3.5 sm:px-5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs sm:text-sm font-bold shrink-0 whitespace-nowrap">
              <span>{lang === 'hi' ? 'पास करें' : 'Open'}</span>
              <ArrowRight className="w-4 h-4" />
            </div>
          </button>

          {/* 2-Column Mobile Grid (All 6 core stats visible on ONE mobile screen!) */}
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-4">
            <button
              type="button"
              onClick={() => onNavigate('deposits')}
              className="text-left p-3.5 sm:p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-teal-500 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 text-xs sm:text-sm font-bold">
                <ArrowDownToLine className="w-4 h-4 shrink-0" />
                <span className="truncate">{lang === 'hi' ? 'जमा पैसे' : 'Deposits'}</span>
              </div>
              <div className="mt-1.5 text-lg sm:text-3xl font-extrabold tabular-nums text-slate-900 dark:text-slate-100 truncate">
                {formatCurrency(overview.totalDeposits)}
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('withdrawals')}
              className="text-left p-3.5 sm:p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-teal-500 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-1.5 text-rose-700 dark:text-rose-400 text-xs sm:text-sm font-bold">
                <ArrowUpFromLine className="w-4 h-4 shrink-0" />
                <span className="truncate">{lang === 'hi' ? 'दिए गए' : 'Paid Out'}</span>
              </div>
              <div className="mt-1.5 text-lg sm:text-3xl font-extrabold tabular-nums text-slate-900 dark:text-slate-100 truncate">
                {formatCurrency(overview.totalWithdrawals)}
              </div>
            </button>

            <div className="p-3.5 sm:p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-1.5 text-teal-700 dark:text-teal-400 text-xs sm:text-sm font-bold">
                <IndianRupee className="w-4 h-4 shrink-0" />
                <span className="truncate">{lang === 'hi' ? 'कुल कमाई' : 'Profit'}</span>
              </div>
              <div className="mt-1.5 text-lg sm:text-3xl font-extrabold tabular-nums text-teal-700 dark:text-teal-400 truncate">
                {formatCurrency(overview.platformRevenue)}
              </div>
            </div>

            <div className="p-3.5 sm:p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400 text-xs sm:text-sm font-bold">
                <Wallet className="w-4 h-4 shrink-0" />
                <span className="truncate">{lang === 'hi' ? 'वॉलेट बैलेंस' : 'Wallets'}</span>
              </div>
              <div className="mt-1.5 text-lg sm:text-3xl font-extrabold tabular-nums text-slate-900 dark:text-slate-100 truncate">
                {formatCurrency(overview.totalWalletBalance)}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('users')}
              className="text-left p-3.5 sm:p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-teal-500 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-1.5 text-sky-700 dark:text-sky-400 text-xs sm:text-sm font-bold">
                <Users className="w-4 h-4 shrink-0" />
                <span className="truncate">{lang === 'hi' ? 'खिलाड़ी' : 'Players'}</span>
              </div>
              <div className="mt-1.5 flex items-baseline gap-2">
                <span className="text-xl sm:text-3xl font-extrabold tabular-nums text-slate-900 dark:text-slate-100">
                  {overview.totalUsers.toLocaleString('en-IN')}
                </span>
                <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 truncate">
                  {overview.onlineUsers} {lang === 'hi' ? 'ऑनलाइन' : 'online'}
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('matches')}
              className="text-left p-3.5 sm:p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-teal-500 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-1.5 text-indigo-700 dark:text-indigo-400 text-xs sm:text-sm font-bold">
                <Dices className="w-4 h-4 shrink-0" />
                <span className="truncate">{lang === 'hi' ? 'चालू मैच' : 'Live Match'}</span>
              </div>
              <div className="mt-1.5 flex items-baseline gap-2">
                <span className="text-xl sm:text-3xl font-extrabold tabular-nums text-slate-900 dark:text-slate-100">
                  {overview.liveMatches.toLocaleString('en-IN')}
                </span>
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400 truncate">
                  / {overview.totalMatches.toLocaleString('en-IN')}
                </span>
              </div>
            </button>
          </div>

          {/* Quick Jump Row — All remaining tools reachable in 1 tap on mobile */}
          <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
            <button
              type="button"
              onClick={() => onNavigate('support')}
              className="min-h-[46px] px-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-sm font-bold text-slate-800 dark:text-slate-100 cursor-pointer"
            >
              <span className="inline-flex items-center gap-2 truncate">
                <MessageSquare className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
                <span className="truncate">{lang === 'hi' ? 'शिकायतें' : 'Complaints'}</span>
              </span>
              <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('deposits')}
              className="min-h-[46px] px-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-sm font-bold text-slate-800 dark:text-slate-100 cursor-pointer"
            >
              <span className="inline-flex items-center gap-2 truncate">
                <ArrowDownToLine className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                <span className="truncate">{lang === 'hi' ? 'जमा रसीदें' : 'Receipts'}</span>
              </span>
              <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>
          </div>
        </>
      ) : null}
    </div>
  );
}

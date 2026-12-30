import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Lang } from '../utils/i18n';

interface PaginationBarProps {
  page: number;
  limit?: number;
  total?: number;
  totalPages: number;
  lang?: Lang;
  loading?: boolean;
  onPageChange: (nextPage: number) => void;
}

export function PaginationBar({
  page,
  limit = 30,
  total,
  totalPages,
  lang = 'en',
  loading = false,
  onPageChange,
}: PaginationBarProps) {
  const effectiveTotal = total ?? totalPages * limit;
  const from = effectiveTotal === 0 ? 0 : (page - 1) * limit + 1;
  const to = Math.min(page * limit, effectiveTotal);

  return (
    <div className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
      <div className="text-xs sm:text-sm font-bold tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">
        {total !== undefined ? `${from}–${to} / ${effectiveTotal}` : `Page ${page} / ${totalPages}`}
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={loading || page <= 1}
          onClick={() => onPageChange(page - 1)}
          aria-label={lang === 'hi' ? 'पिछला पेज' : 'Previous page'}
          className="min-h-[38px] inline-flex items-center gap-1 px-2.5 sm:px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
        >
          <ChevronLeft className="w-4 h-4 shrink-0" />
          <span>{lang === 'hi' ? 'पिछला' : 'Prev'}</span>
        </button>
        <span className="px-2 text-xs sm:text-sm font-extrabold tabular-nums text-slate-900 dark:text-slate-100 whitespace-nowrap">
          {page} / {totalPages}
        </span>
        <button
          type="button"
          disabled={loading || page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          aria-label={lang === 'hi' ? 'अगला पेज' : 'Next page'}
          className="min-h-[38px] inline-flex items-center gap-1 px-2.5 sm:px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
        >
          <span>{lang === 'hi' ? 'अगला' : 'Next'}</span>
          <ChevronRight className="w-4 h-4 shrink-0" />
        </button>
      </div>
    </div>
  );
}

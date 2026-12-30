import React, { useEffect, useState } from 'react';
import { Trophy } from 'lucide-react';
import { apiRequest } from '../services/api';
import type { AdminRole, LudoMatch } from '../types/admin';
import { formatCurrency } from '../utils/format';
import type { Lang } from '../utils/i18n';
import { Dialog } from './Dialog';
import { PaginationBar } from './PaginationBar';
import { StatusText } from './StatusText';

const PAGE_SIZE = 20;

interface MatchesViewProps {
  role: AdminRole;
  lang: Lang;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function MatchesView({ role, lang, onNotify }: MatchesViewProps) {
  const [matches, setMatches] = useState<LudoMatch[]>([]);
  const [filter, setFilter] = useState<'all' | 'live' | 'disputed' | 'completed'>('all');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<LudoMatch | null>(null);
  const [resolution, setResolution] = useState<'player1_win' | 'player2_win' | 'cancel_refund'>('player2_win');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isSuperAdmin = role === 'super_admin';

  async function load(status = filter, targetPage = page) {
    setLoading(true);
    try {
      const res = await apiRequest<{
        matches: LudoMatch[];
        total?: number;
        page?: number;
        totalPages?: number;
      }>(`/api/admin/matches?status=${status}&page=${targetPage}&limit=${PAGE_SIZE}`);
      setMatches(res.matches);
      setTotal(res.total ?? res.matches.length);
      setPage(res.page ?? targetPage);
      setTotalPages(res.totalPages ?? 1);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to load matches', 'error');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load(filter, page);
  }, [filter, page]);

  async function handleResolve(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setSubmitting(true);
    try {
      const res = await apiRequest<{ match: LudoMatch }>(`/api/admin/matches/${selected.id}/resolve`, {
        method: 'POST',
        body: JSON.stringify({ resolution, reason }),
      });
      onNotify(lang === 'hi' ? 'मैच का फैसला सेव हो गया' : 'Match result updated.');
      setSelected(res.match);
      setReason('');
      await load(filter);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to update match', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  const tabs: { id: typeof filter; en: string; hi: string }[] = [
    { id: 'all', en: 'All', hi: 'सभी' },
    { id: 'live', en: 'Live', hi: 'चालू' },
    { id: 'disputed', en: 'Dispute', hi: 'विवाद' },
    { id: 'completed', en: 'Finished', hi: 'पूरा' },
  ];

  return (
    <div className="space-y-3 sm:space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
        <p className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-400">
          {lang === 'hi'
            ? 'चालू और विवाद वाले मैच देखें और विजेता चुनें'
            : 'Check live & disputed games and set winners'}
        </p>
        <div className="grid grid-cols-4 sm:flex items-center gap-1 p-1 rounded-xl bg-slate-200/80 dark:bg-slate-800">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setFilter(tab.id);
                setPage(1);
              }}
              className={`min-h-[38px] px-2.5 sm:px-3.5 text-xs sm:text-sm font-bold rounded-lg cursor-pointer whitespace-nowrap transition-colors ${
                filter === tab.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {lang === 'hi' ? tab.hi : tab.en}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-[60px] animate-pulse" />
          ))}
        </div>
      ) : matches.length === 0 ? (
        <div className="p-8 text-center rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <p className="text-base font-bold text-slate-700 dark:text-slate-300">
            {lang === 'hi' ? 'कोई मैच नहीं मिला' : 'No matches found'}
          </p>
        </div>
      ) : (
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
          {matches.map((m, idx) => {
            const rowNum = (page - 1) * PAGE_SIZE + idx + 1;
            return (
              <div
                key={m.id}
                className="px-3 py-2.5 sm:px-4 sm:py-3 flex items-center justify-between gap-2 hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
              >
                <div className="min-w-0 flex items-center gap-2">
                  <span className="text-xs font-extrabold tabular-nums text-slate-400 w-5 shrink-0">
                    {rowNum}.
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm sm:text-[15px] font-extrabold text-slate-900 dark:text-slate-100 truncate leading-tight">
                      {m.player1Name} <span className="text-xs font-bold text-slate-400">vs</span> {m.player2Name}
                    </div>
                    <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate">
                      <span className="font-mono">{lang === 'hi' ? 'रूम' : 'Room'} {m.roomCode}</span>
                      <span>·</span>
                      <span className="tabular-nums">{formatCurrency(m.entryFee)} → <strong className="text-teal-700 dark:text-teal-400">{formatCurrency(m.prizePool)}</strong></span>
                      {m.winnerName && (
                        <>
                          <span>·</span>
                          <span className="inline-flex items-center gap-0.5 text-emerald-700 dark:text-emerald-400 truncate">
                            <Trophy className="w-3 h-3 shrink-0" />
                            {m.winnerName}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div className="hidden sm:block">
                    <StatusText status={m.status} lang={lang} />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelected(m);
                      setReason('');
                    }}
                    className="min-h-[36px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-slate-100 cursor-pointer whitespace-nowrap"
                  >
                    {m.status === 'disputed' || m.status === 'live'
                      ? lang === 'hi'
                        ? 'फैसला'
                        : 'Decide'
                      : lang === 'hi'
                        ? 'देखें'
                        : 'View'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <PaginationBar
        page={page}
        limit={PAGE_SIZE}
        total={total}
        totalPages={totalPages}
        lang={lang}
        loading={loading}
        onPageChange={(next) => {
          setPage(next);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      {/* Match Detail & Winner Settlement Modal */}
      <Dialog
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `${selected.player1Name} vs ${selected.player2Name}` : ''}
        subtitle={selected ? `${lang === 'hi' ? 'रूम' : 'Room'} ${selected.roomCode}` : ''}
        size="md"
      >
        {selected && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                <div className="text-sm font-semibold text-slate-500">{lang === 'hi' ? 'एंट्री' : 'Entry'}</div>
                <div className="text-2xl font-extrabold tabular-nums">{formatCurrency(selected.entryFee)}</div>
              </div>
              <div className="p-4 rounded-xl bg-teal-50/70 dark:bg-teal-950/30">
                <div className="text-sm font-semibold text-teal-800 dark:text-teal-300">{lang === 'hi' ? 'इनाम' : 'Prize'}</div>
                <div className="text-2xl font-extrabold tabular-nums text-teal-700 dark:text-teal-400">
                  {formatCurrency(selected.prizePool)}
                </div>
              </div>
            </div>

            {selected.disputeNote && (
              <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-[15px] font-medium text-amber-900 dark:text-amber-200">
                {selected.disputeNote}
              </div>
            )}

            {(selected.status === 'disputed' || selected.status === 'live') && isSuperAdmin && (
              <form onSubmit={handleResolve} className="space-y-4 pt-3 border-t border-slate-200 dark:border-slate-800">
                <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
                  {lang === 'hi' ? 'कौन जीता? चुनें:' : 'Choose Result:'}
                </h3>
                <div className="space-y-2.5">
                  {[
                    { id: 'player1_win', label: `${selected.player1Name} ${lang === 'hi' ? 'जीता' : 'Wins'}` },
                    { id: 'player2_win', label: `${selected.player2Name} ${lang === 'hi' ? 'जीता' : 'Wins'}` },
                    { id: 'cancel_refund', label: lang === 'hi' ? 'रद्द करें और दोनों के पैसे लौटाएं' : 'Cancel & Refund Both' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setResolution(opt.id as typeof resolution)}
                      className={`w-full min-h-[52px] px-4 rounded-xl border text-left text-[15px] font-bold cursor-pointer transition-colors ${
                        resolution === opt.id
                          ? 'border-teal-700 bg-teal-50 dark:bg-teal-950/40 text-teal-800 dark:text-teal-300'
                          : 'border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <input
                  required
                  minLength={6}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder={lang === 'hi' ? 'कारण लिखें (जैसे: स्क्रीनशॉट देखा)' : 'Write reason (e.g. checked proof)'}
                  className="w-full min-h-[48px] px-4 text-base rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[52px] rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-base font-bold cursor-pointer disabled:opacity-60"
                >
                  {submitting
                    ? '...'
                    : lang === 'hi'
                      ? 'फैसला पक्का करें'
                      : 'Save Result'}
                </button>
              </form>
            )}
          </div>
        )}
      </Dialog>
    </div>
  );
}

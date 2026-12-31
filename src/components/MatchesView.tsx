import React, { useState } from 'react';
import { CheckCircle2, RefreshCw, RotateCcw, Search, ShieldCheck, Trophy, X, XCircle } from 'lucide-react';
import { apiRequest, resolveMediaUrl } from '../services/api';
import { formatCurrency, formatDateTime } from '../utils/format';
import type { Lang } from '../utils/i18n';
import { PaginationBar } from './PaginationBar';

interface MatchesViewProps {
  role: string;
  lang: Lang;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

function parseLkSummary(rawOrRes: any) {
  if (!rawOrRes) return null;
  const raw = rawOrRes.ludoKingRaw || rawOrRes;
  if (!raw) return null;
  const tableStatus = raw.table_status || raw.rawStatus || rawOrRes.game_status || '';
  const ownerName = raw.owner_name || raw.ownerName || '';
  const ownerStatus = raw.owner_status || raw.ownerStatus || '';
  const player1Name = raw.player1_name || raw.player1Name || '';
  const player1Status = raw.player1_status || raw.player1Status || '';
  const winnerName = rawOrRes.winner_name || '';
  if (!tableStatus && !ownerName && !player1Name && !winnerName && !rawOrRes.creator_name) {
    return null;
  }
  return {
    tableStatus: tableStatus || 'Checked',
    ownerText: ownerName ? `${ownerName}${ownerStatus ? ` — ${ownerStatus}` : ''}` : (rawOrRes.creator_name || '—'),
    player1Text: player1Name ? `${player1Name}${player1Status ? ` — ${player1Status}` : ''}` : (rawOrRes.player_name || '—'),
    ownerStatus: String(ownerStatus || '').toUpperCase(),
    player1Status: String(player1Status || '').toUpperCase(),
    winnerName,
  };
}

export function MatchesView({ lang, onNotify }: MatchesViewProps) {
  const [battles, setBattles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [lkCache, setLkCache] = useState<Record<string, any>>({});
  const [checkingId, setCheckingId] = useState('');
  const [zoomImage, setZoomImage] = useState<string>('');

  async function load(p = page, st = statusFilter, q = search) {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        page: String(p),
        limit: '30',
        ...(st ? { status: st } : {}),
        ...(q.trim() ? { search: q.trim() } : {}),
      });
      const res = await apiRequest<any>(`/api/admin/battles?${qs.toString()}`);
      const list = Array.isArray(res?.data) ? res.data : [];
      const rank = (b: any) => {
        const s = String(b.status || '').toUpperCase();
        const state = String(b.state || '').toLowerCase();
        if (['DISPUTED', 'DISPUTE', 'HOLD'].includes(s) || state === 'hold') return 0;
        if (['RUNNING', 'PLAYING'].includes(s) || state === 'playing' || state === 'running') return 1;
        if (['OPEN', 'WAITING', 'REQUESTED'].includes(s) || state === 'open' || state === 'requested') return 2;
        return 3;
      };
      list.sort((a: any, b: any) => rank(a) - rank(b));
      setBattles(list);
      setTotalPages(Number(res?.totalPages || 1));
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to load battles', 'error');
    } finally {
      setLoading(false);
    }
  }

  React.useEffect(() => {
    load(page, statusFilter, search);
  }, [page, statusFilter]);

  async function handleDeclareWinner(battle: any, winnerRole: 'creator' | 'player') {
    const id = String(battle._id || battle.id);
    const winnerId = winnerRole === 'creator'
      ? String(battle.creator?._id || battle.creator?.id || '')
      : String(battle.player?._id || battle.player?.id || '');
    if (!winnerId) {
      onNotify('Winner player missing', 'error');
      return;
    }
    try {
      await apiRequest('/api/admin/battles/declare-winner', {
        method: 'POST',
        body: JSON.stringify({ battleId: id, id, winnerId, winnerRole }),
      });
      onNotify('Winner declared & prize credited');
      load(page, statusFilter, search);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Declare winner failed', 'error');
    }
  }

  async function handleCancelBattle(battle: any) {
    const id = String(battle._id || battle.id);
    try {
      await apiRequest('/api/admin/battles/cancel', {
        method: 'POST',
        body: JSON.stringify({ battleId: id, id }),
      });
      onNotify('Battle cancelled & refunded');
      load(page, statusFilter, search);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Cancel failed', 'error');
    }
  }

  async function handleReverseBattle(battle: any) {
    const id = String(battle._id || battle.id);
    try {
      await apiRequest('/api/admin/battle/reverse', {
        method: 'POST',
        body: JSON.stringify({ battleId: id, id }),
      });
      onNotify('Battle settlement reversed');
      load(page, statusFilter, search);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Reverse failed', 'error');
    }
  }

  async function handleCheckLkResult(battle: any) {
    const id = String(battle._id || battle.id);
    setCheckingId(id);
    try {
      const res = await apiRequest<any>(`/api/admin/lk-result/${id}`);
      const payload = res?.data || res;
      setLkCache((prev) => ({ ...prev, [id]: payload }));
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'LK API check failed', 'error');
    } finally {
      setCheckingId('');
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: '', label: 'All' },
            { id: 'HOLD', label: 'Hold / Dispute' },
            { id: 'RUNNING', label: 'Running' },
            { id: 'WAITING', label: 'Open' },
            { id: 'COMPLETED', label: 'Completed' },
          ].map((tab) => (
            <button
              key={tab.id || 'all'}
              type="button"
              onClick={() => { setStatusFilter(tab.id); setPage(1); }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                statusFilter === tab.id
                  ? 'bg-teal-700 text-white'
                  : 'bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && (setPage(1), load(1, statusFilter, search))}
              placeholder={lang === 'hi' ? 'रूम कोड, खिलाड़ी खोजें...' : 'Search room code, player...'}
              className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold"
            />
          </div>
          <button
            type="button"
            onClick={() => load(page, statusFilter, search)}
            className="h-9 px-3 rounded-lg bg-slate-900 dark:bg-slate-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {battles.length === 0 && !loading ? (
          <div className="p-8 text-center rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-500">
            No battles found.
          </div>
        ) : (
          battles.map((b) => {
            const id = String(b._id || b.id);
            const st = String(b.status || b.state || 'OPEN').toUpperCase();
            const isCompleted = ['COMPLETED', 'RESOLVED'].includes(st) || b.settlementStatus === 'SETTLED';
            const isCancelled = ['CANCELLED', 'CLOSED'].includes(st) || b.settlementStatus === 'CANCELLED';
            const cImg = resolveMediaUrl(b.creatorScreenshot || b.results?.creator?.screenshot || b.winnerScreenShot?.creator);
            const pImg = resolveMediaUrl(b.playerScreenshot || b.results?.player?.screenshot || b.winnerScreenShot?.player);
            const lk = parseLkSummary(lkCache[id] || b.apiRawResponse);

            return (
              <div
                key={id}
                className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3 text-xs"
              >
                {/* Top bar */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-base font-extrabold">{formatCurrency(Number(b.amount || b.entryFee || 0))}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                      ['HOLD', 'DISPUTE', 'DISPUTED'].includes(st)
                        ? 'bg-amber-100 text-amber-800'
                        : isCompleted
                          ? 'bg-emerald-100 text-emerald-800'
                          : isCancelled
                            ? 'bg-red-100 text-red-700'
                            : 'bg-sky-100 text-sky-800'
                    }`}>
                      {st}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono font-bold">
                      Room: {b.roomCode || '—'}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-400">{formatDateTime(b.createdAt)}</span>
                </div>

                {/* Players & Screenshots side by side */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/70 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-extrabold truncate">Creator: {b.creator?.username || b.creator?.name || '—'}</div>
                      <div className="text-slate-500">{b.creator?.phone || '—'}</div>
                      <div className="mt-0.5 font-bold">
                        Result: <span className="text-teal-700 dark:text-teal-400">{b.results?.creator?.result || 'NONE'}</span>
                      </div>
                    </div>
                    {cImg && (
                      <button type="button" onClick={() => setZoomImage(cImg)} className="shrink-0 cursor-pointer">
                        <img
                          src={cImg}
                          alt="Creator Screenshot"
                          referrerPolicy="no-referrer"
                          className="w-16 h-16 rounded-lg object-cover border border-slate-300 dark:border-slate-600"
                        />
                      </button>
                    )}
                  </div>

                  <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/70 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-extrabold truncate">Player: {b.player?.username || b.player?.name || 'Waiting...'}</div>
                      <div className="text-slate-500">{b.player?.phone || '—'}</div>
                      <div className="mt-0.5 font-bold">
                        Result: <span className="text-teal-700 dark:text-teal-400">{b.results?.player?.result || 'NONE'}</span>
                      </div>
                    </div>
                    {pImg && (
                      <button type="button" onClick={() => setZoomImage(pImg)} className="shrink-0 cursor-pointer">
                        <img
                          src={pImg}
                          alt="Player Screenshot"
                          referrerPolicy="no-referrer"
                          className="w-16 h-16 rounded-lg object-cover border border-slate-300 dark:border-slate-600"
                        />
                      </button>
                    )}
                  </div>
                </div>

                {/* Ludo King API Result directly on front card */}
                {lk && (
                  <div className="p-2.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2 font-bold text-indigo-900 dark:text-indigo-200">
                      <span>Ludo King API Status: {lk.tableStatus}</span>
                      {lk.winnerName && (
                        <span className="px-2 py-0.5 rounded bg-emerald-600 text-white text-[11px]">
                          API Winner: {lk.winnerName}
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[11px]">
                      <div>Creator (LK): <strong>{lk.ownerText}</strong></div>
                      <div>Player (LK): <strong>{lk.player1Text}</strong></div>
                    </div>
                  </div>
                )}

                {/* Direct 1-tap Actions */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <button
                    type="button"
                    disabled={checkingId === id}
                    onClick={() => handleCheckLkResult(b)}
                    className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>{checkingId === id ? 'Checking...' : 'Check LK API'}</span>
                  </button>

                  {!isCompleted && !isCancelled && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleDeclareWinner(b, 'creator')}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Trophy className="w-3.5 h-3.5" />
                        <span>Creator Won</span>
                      </button>
                      {b.player && (
                        <button
                          type="button"
                          onClick={() => handleDeclareWinner(b, 'player')}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Player Won</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleCancelBattle(b)}
                        className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Cancel &amp; Refund</span>
                      </button>
                    </>
                  )}

                  {isCompleted && (
                    <button
                      type="button"
                      onClick={() => handleReverseBattle(b)}
                      className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reverse Result</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      <PaginationBar page={page} totalPages={totalPages} onPageChange={setPage} />

      {/* Full-size Screenshot Zoom Modal */}
      {zoomImage && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setZoomImage('')}
        >
          <button
            type="button"
            onClick={() => setZoomImage('')}
            className="absolute top-4 right-4 p-2 rounded-full bg-white text-slate-900 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={zoomImage}
            alt="Screenshot Zoom"
            referrerPolicy="no-referrer"
            className="max-w-full max-h-[90vh] rounded-xl object-contain"
          />
        </div>
      )}
    </div>
  );
}

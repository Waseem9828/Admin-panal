import React, { useEffect, useState } from 'react';
import { CheckCircle2, Eye, RefreshCw, RotateCcw, Search, ShieldCheck, Trophy, XCircle } from 'lucide-react';
import { apiRequest, resolveMediaUrl } from '../services/api';
import { formatCurrency, formatDateTime } from '../utils/format';
import type { Lang } from '../utils/i18n';
import { Dialog } from './Dialog';
import { PaginationBar } from './PaginationBar';

interface MatchesViewProps {
  role: string;
  lang: Lang;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function MatchesView({ lang, onNotify }: MatchesViewProps) {
  const [battles, setBattles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selected, setSelected] = useState<any | null>(null);
  const [roomInput, setRoomInput] = useState('');
  const [lkResult, setLkResult] = useState<any | null>(null);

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
        const st = String(b.state || '').toLowerCase();
        if (['DISPUTED', 'DISPUTE', 'HOLD'].includes(s) || st === 'hold') return 0;
        if (['RUNNING', 'PLAYING'].includes(s) || st === 'playing' || st === 'running') return 1;
        if (['OPEN', 'WAITING', 'REQUESTED'].includes(s) || st === 'open' || st === 'requested') return 2;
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

  useEffect(() => {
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
      setSelected(null);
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
      setSelected(null);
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
      setSelected(null);
      load(page, statusFilter, search);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Reverse failed', 'error');
    }
  }

  async function handleSetRoomCode(battle: any) {
    const id = String(battle._id || battle.id);
    if (!roomInput.trim()) return;
    try {
      await apiRequest('/api/admin/battles/set-room-code', {
        method: 'POST',
        body: JSON.stringify({ battleId: id, id, roomCode: roomInput.trim() }),
      });
      onNotify('Room code updated');
      load(page, statusFilter, search);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Room code update failed', 'error');
    }
  }

  async function handleCheckLkResult(battle: any) {
    const id = String(battle._id || battle.id);
    try {
      const res = await apiRequest<any>(`/api/admin/lk-result/${id}`);
      setLkResult(res?.data || res);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'LK result check failed', 'error');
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
            { id: 'WAITING', label: 'Open / Waiting' },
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

      <div className="space-y-2.5">
        {battles.length === 0 && !loading ? (
          <div className="p-8 text-center rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-500">
            No battles found.
          </div>
        ) : (
          battles.map((b) => {
            const id = String(b._id || b.id);
            const st = String(b.status || b.state || 'OPEN').toUpperCase();
            return (
              <div
                key={id}
                className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-base font-extrabold">{formatCurrency(Number(b.amount || b.entryFee || 0))}</span>
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[11px] font-bold">
                      {st}
                    </span>
                    <span className="text-xs font-bold text-teal-700 dark:text-teal-400">
                      Room: {b.roomCode || '—'}
                    </span>
                  </div>
                  <div className="text-xs text-slate-700 dark:text-slate-300">
                    Creator: <strong>{b.creator?.username || b.creator?.name || '—'}</strong> ({b.creator?.phone || '—'})
                    {' '}vs{' '}
                    Player: <strong>{b.player?.username || b.player?.name || 'Waiting...'}</strong> ({b.player?.phone || '—'})
                  </div>
                  <div className="text-[11px] text-slate-400">{formatDateTime(b.createdAt)}</div>
                </div>

                <button
                  type="button"
                  onClick={() => { setSelected(b); setRoomInput(b.roomCode || ''); setLkResult(null); }}
                  className="px-3.5 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Manage Match</span>
                </button>
              </div>
            );
          })
        )}
      </div>

      <PaginationBar page={page} totalPages={totalPages} onPageChange={setPage} />

      <Dialog open={!!selected} onClose={() => setSelected(null)} title={`Manage Match — Room ${selected?.roomCode || '—'}`}>
        {selected && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800 space-y-1">
                <div className="font-bold">Creator: {selected.creator?.username || selected.creator?.name}</div>
                <div>Phone: {selected.creator?.phone}</div>
                <div>Result: <strong>{selected.results?.creator?.result || 'NONE'}</strong></div>
                {selected.results?.creator?.screenshot && (
                  <a href={resolveMediaUrl(selected.results.creator.screenshot)} target="_blank" rel="noreferrer" className="text-teal-600 underline font-bold block">
                    View Creator Screenshot
                  </a>
                )}
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800 space-y-1">
                <div className="font-bold">Player: {selected.player?.username || selected.player?.name || '—'}</div>
                <div>Phone: {selected.player?.phone || '—'}</div>
                <div>Result: <strong>{selected.results?.player?.result || 'NONE'}</strong></div>
                {selected.results?.player?.screenshot && (
                  <a href={resolveMediaUrl(selected.results.player.screenshot)} target="_blank" rel="noreferrer" className="text-teal-600 underline font-bold block">
                    View Player Screenshot
                  </a>
                )}
              </div>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={roomInput}
                onChange={(e) => setRoomInput(e.target.value)}
                placeholder="8-digit Room Code"
                className="flex-1 h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
              <button
                type="button"
                onClick={() => handleSetRoomCode(selected)}
                className="px-3 h-9 rounded-lg bg-slate-800 text-white font-bold cursor-pointer"
              >
                Set Room
              </button>
              <button
                type="button"
                onClick={() => handleCheckLkResult(selected)}
                className="px-3 h-9 rounded-lg bg-sky-600 text-white font-bold flex items-center gap-1 cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>LK API</span>
              </button>
            </div>

            {lkResult && (
              <pre className="p-2.5 rounded-lg bg-slate-900 text-emerald-300 overflow-x-auto text-[11px]">
                {JSON.stringify(lkResult, null, 2)}
              </pre>
            )}

            <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => handleDeclareWinner(selected, 'creator')}
                className="px-3 py-2 rounded-lg bg-emerald-600 text-white font-bold flex items-center gap-1 cursor-pointer"
              >
                <Trophy className="w-3.5 h-3.5" />
                <span>Creator Won</span>
              </button>
              {selected.player && (
                <button
                  type="button"
                  onClick={() => handleDeclareWinner(selected, 'player')}
                  className="px-3 py-2 rounded-lg bg-emerald-600 text-white font-bold flex items-center gap-1 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Player Won</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => handleCancelBattle(selected)}
                className="px-3 py-2 rounded-lg bg-red-600 text-white font-bold flex items-center gap-1 cursor-pointer"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>Cancel & Refund</span>
              </button>
              <button
                type="button"
                onClick={() => handleReverseBattle(selected)}
                className="px-3 py-2 rounded-lg bg-amber-600 text-white font-bold flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reverse Result</span>
              </button>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}

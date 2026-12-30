import React, { useEffect, useState } from 'react';
import { ArrowLeft, Send } from 'lucide-react';
import { apiRequest } from '../services/api';
import type { AdminRole, SupportTicket } from '../types/admin';
import { canPerform, formatDateTime } from '../utils/format';
import type { Lang } from '../utils/i18n';
import { PaginationBar } from './PaginationBar';
import { StatusText } from './StatusText';

const PAGE_SIZE = 20;

interface SupportViewProps {
  role: AdminRole;
  lang: Lang;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function SupportView({ role, lang, onNotify }: SupportViewProps) {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [selectedId, setSelectedId] = useState<string>('');
  const [mobileShowThread, setMobileShowThread] = useState(false);
  const [reply, setReply] = useState('');
  const [sending, setSending] = useState(false);

  const canWrite = canPerform(role, 'support:write');

  async function load(targetPage = page) {
    setLoading(true);
    try {
      const res = await apiRequest<{
        tickets: SupportTicket[];
        total?: number;
        page?: number;
        totalPages?: number;
      }>(`/api/admin/support-tickets?category=all&page=${targetPage}&limit=${PAGE_SIZE}`);
      setTickets(res.tickets);
      setTotal(res.total ?? res.tickets.length);
      setPage(res.page ?? targetPage);
      setTotalPages(res.totalPages ?? 1);
      if (res.tickets.length > 0 && !res.tickets.some((t) => t.id === selectedId)) {
        setSelectedId(res.tickets[0].id);
      }
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to load complaints', 'error');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load(page);
  }, [page]);

  const active = tickets.find((t) => t.id === selectedId) || null;

  async function handleReply(e: React.FormEvent, markResolved = false) {
    e.preventDefault();
    if (!active || !reply.trim()) return;
    setSending(true);
    try {
      const nextStatus = markResolved ? 'resolved' : 'in_progress';
      const res = await apiRequest<{ ticket: SupportTicket }>(
        `/api/admin/support-tickets/${active.id}/reply`,
        {
          method: 'POST',
          body: JSON.stringify({ message: reply.trim(), status: nextStatus }),
        }
      );
      setTickets((prev) => prev.map((t) => (t.id === res.ticket.id ? res.ticket : t)));
      setReply('');
      onNotify(lang === 'hi' ? 'जवाब भेज दिया गया' : 'Reply sent.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not send reply', 'error');
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="grid lg:grid-cols-12 gap-5 items-stretch">
      {/* Complaint List */}
      <div
        className={`lg:col-span-5 flex flex-col gap-2.5 ${
          mobileShowThread ? 'hidden lg:flex' : 'flex'
        }`}
      >
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
          {tickets.length === 0 ? (
            <div className="p-8 text-center text-sm font-bold text-slate-500">
              {lang === 'hi' ? 'कोई शिकायत नहीं है' : 'No complaints right now'}
            </div>
          ) : (
            tickets.map((t, idx) => {
              const rowNum = (page - 1) * PAGE_SIZE + idx + 1;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(t.id);
                    setMobileShowThread(true);
                  }}
                  className={`w-full text-left px-3 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer flex items-start gap-2 ${
                    selectedId === t.id ? 'lg:bg-teal-50/70 lg:dark:bg-teal-950/30' : ''
                  }`}
                >
                  <span className="text-xs font-extrabold tabular-nums text-slate-400 w-5 shrink-0 pt-0.5">
                    {rowNum}.
                  </span>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm sm:text-[15px] font-extrabold text-slate-900 dark:text-slate-100 truncate">
                        {t.userName}
                      </span>
                      <StatusText status={t.status} lang={lang} />
                    </div>
                    <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 truncate">
                      {t.subject}
                    </div>
                    <div className="text-[11px] font-medium text-slate-500">{formatDateTime(t.updatedAt)}</div>
                  </div>
                </button>
              );
            })
          )}
        </div>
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
      </div>

      {/* Chat Thread */}
      <div
        className={`lg:col-span-7 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col min-h-[440px] ${
          !mobileShowThread ? 'hidden lg:flex' : 'flex'
        }`}
      >
        {!active ? (
          <div className="flex-1 flex items-center justify-center text-base font-bold text-slate-500 p-8">
            {lang === 'hi' ? 'बाएं से कोई शिकायत चुनें' : 'Select a complaint to read'}
          </div>
        ) : (
          <>
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 space-y-2">
              <button
                type="button"
                onClick={() => setMobileShowThread(false)}
                className="lg:hidden inline-flex items-center gap-2 min-h-[40px] text-sm font-bold text-teal-700 dark:text-teal-400 cursor-pointer"
              >
                <ArrowLeft className="w-5 h-5" />
                <span>{lang === 'hi' ? 'वापस सूची पर' : 'Back'}</span>
              </button>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900 dark:text-slate-100">
                    {active.userName}
                  </h2>
                  <p className="text-[15px] font-semibold text-slate-600 dark:text-slate-400 mt-0.5">
                    {active.subject}
                  </p>
                </div>
                <StatusText status={active.status} lang={lang} size="md" />
              </div>
            </div>

            <div className="flex-1 p-5 space-y-3 overflow-y-auto max-h-[380px]">
              {active.messages.map((m) => (
                <div
                  key={m.id}
                  className={`p-4 rounded-2xl text-[15px] max-w-[92%] sm:max-w-[85%] ${
                    m.sender === 'admin'
                      ? 'ml-auto bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800'
                      : 'bg-slate-100 dark:bg-slate-800'
                  }`}
                >
                  <div className="text-xs font-bold text-slate-500 mb-1">
                    {m.sender === 'admin' ? (lang === 'hi' ? 'आप (एडमिन)' : 'You') : m.senderName}
                  </div>
                  <p className="font-medium text-slate-900 dark:text-slate-100 leading-relaxed">{m.text}</p>
                </div>
              ))}
            </div>

            {canWrite && (
              <form onSubmit={(e) => handleReply(e, false)} className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
                <textarea
                  rows={2}
                  required
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  placeholder={lang === 'hi' ? 'अपना जवाब यहाँ लिखें...' : 'Write your reply here...'}
                  className="w-full px-4 py-3 text-base rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
                <div className="grid sm:grid-cols-2 gap-3">
                  <button
                    type="submit"
                    disabled={sending}
                    className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-[15px] font-bold cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span>{lang === 'hi' ? 'जवाब भेजें' : 'Send Reply'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={sending || !reply.trim()}
                    onClick={(e) => handleReply(e, true)}
                    className="min-h-[48px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-[15px] font-bold cursor-pointer disabled:opacity-50"
                  >
                    {lang === 'hi' ? 'भेजें और हल करें' : 'Send & Solve'}
                  </button>
                </div>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
}

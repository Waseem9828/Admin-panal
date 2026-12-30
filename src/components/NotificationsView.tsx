import React, { useEffect, useState } from 'react';
import { Send } from 'lucide-react';
import { apiRequest } from '../services/api';
import type { AdminRole, NotificationRecord, PlayerUser } from '../types/admin';
import { canPerform, formatDateTime } from '../utils/format';
import { StatusText } from './StatusText';

interface NotificationsViewProps {
  role: AdminRole;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function NotificationsView({ role, onNotify }: NotificationsViewProps) {
  const [history, setHistory] = useState<NotificationRecord[]>([]);
  const [users, setUsers] = useState<PlayerUser[]>([]);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [type, setType] = useState<NotificationRecord['type']>('promotional');
  const [audience, setAudience] = useState<'all' | 'selected'>('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [sending, setSending] = useState(false);

  const canWrite = canPerform(role, 'notifications:write');

  async function load() {
    try {
      const [nRes, uRes] = await Promise.all([
        apiRequest<{ notifications: NotificationRecord[] }>('/api/admin/notifications'),
        apiRequest<{ users: PlayerUser[] }>('/api/admin/users'),
      ]);
      setHistory(nRes.notifications);
      setUsers(uRes.users);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to load notifications', 'error');
    }
  }

  useEffect(() => {
    load();
  }, []);

  function toggleUser(id: string) {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    try {
      await apiRequest('/api/admin/notifications', {
        method: 'POST',
        body: JSON.stringify({
          title,
          message,
          type,
          audience,
          targetUserIds: audience === 'selected' ? selectedIds : undefined,
        }),
      });
      onNotify('Announcement dispatched and recorded in notification history.');
      setTitle('');
      setMessage('');
      setSelectedIds([]);
      await load();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Dispatch failed', 'error');
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          Notifications & Announcements
        </h1>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          Send deposit/withdrawal updates, match notices, promotional campaigns, or maintenance alerts.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <h2 className="text-sm font-semibold mb-4">Compose Announcement</h2>
          {!canWrite ? (
            <p className="text-xs text-slate-500">
              Only Super Admin or Support Admin roles can broadcast notifications.
            </p>
          ) : (
            <form onSubmit={handleSend} className="space-y-4">
              <div>
                <label className="block text-xs font-medium mb-1">Category</label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as NotificationRecord['type'])}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  <option value="promotional">Promotional Announcement</option>
                  <option value="maintenance">Maintenance Alert</option>
                  <option value="deposit">Deposit Confirmation</option>
                  <option value="withdrawal">Withdrawal Update</option>
                  <option value="match_result">Match Result Notice</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Title</label>
                <input
                  required
                  minLength={3}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Sunday Classic Tournament"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Message</label>
                <textarea
                  required
                  minLength={6}
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Write clear player-facing notification text..."
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1.5">Audience</label>
                <div className="flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 w-fit">
                  <button
                    type="button"
                    onClick={() => setAudience('all')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                      audience === 'all' ? 'bg-white dark:bg-slate-900 shadow-xs' : 'text-slate-500'
                    }`}
                  >
                    All players ({users.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setAudience('selected')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                      audience === 'selected' ? 'bg-white dark:bg-slate-900 shadow-xs' : 'text-slate-500'
                    }`}
                  >
                    Selected ({selectedIds.length})
                  </button>
                </div>
              </div>
              {audience === 'selected' && (
                <div className="max-h-36 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg px-3">
                  {users.map((u) => (
                    <label key={u.id} className="flex items-center gap-2 py-2 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(u.id)}
                        onChange={() => toggleUser(u.id)}
                      />
                      <span className="truncate">{u.name}</span>
                      <span className="font-mono text-[10px] text-slate-400 ml-auto">{u.id}</span>
                    </label>
                  ))}
                </div>
              )}
              <button
                type="submit"
                disabled={sending}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 text-xs font-semibold rounded-lg bg-teal-700 hover:bg-teal-800 text-white cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                {sending ? 'Sending...' : 'Send notification'}
              </button>
            </form>
          )}
        </div>

        <div className="lg:col-span-7 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 text-sm font-semibold">
            Notification History
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {history.map((n) => (
              <div key={n.id} className="p-4 text-xs space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-semibold text-slate-900 dark:text-slate-100">{n.title}</div>
                  <StatusText status={n.status} />
                </div>
                <p className="text-slate-600 dark:text-slate-400 leading-relaxed">{n.message}</p>
                <div className="pt-1 flex flex-wrap items-center gap-x-2 text-[11px] text-slate-500">
                  <span className="capitalize">{n.type.replace('_', ' ')}</span>
                  <span aria-hidden="true">·</span>
                  <span>{n.recipientCount} recipient(s)</span>
                  <span aria-hidden="true">·</span>
                  <span>by {n.sentBy}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">{formatDateTime(n.sentAt)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { apiRequest } from '../services/api';
import type {
  AdminActivityLog,
  AdminRole,
  AdminSession,
  AdminUser,
  LoginHistoryEntry,
} from '../types/admin';
import { formatDateTime, getRoleLabel } from '../utils/format';
import { Dialog } from './Dialog';
import { StatusText } from './StatusText';

interface SecurityViewProps {
  currentAdmin: AdminUser;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function SecurityView({ currentAdmin, onNotify }: SecurityViewProps) {
  const [tab, setTab] = useState<'admins' | 'sessions' | 'logins' | 'activity'>('admins');
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [sessions, setSessions] = useState<AdminSession[]>([]);
  const [history, setHistory] = useState<LoginHistoryEntry[]>([]);
  const [activity, setActivity] = useState<AdminActivityLog[]>([]);
  const [createOpen, setCreateOpen] = useState(false);

  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newRole, setNewRole] = useState<AdminRole>('support_admin');
  const [new2FA, setNew2FA] = useState(true);
  const [saving, setSaving] = useState(false);

  const isSuper = currentAdmin.role === 'super_admin';

  async function load() {
    try {
      const [aRes, sRes, hRes, lRes] = await Promise.all([
        apiRequest<{ admins: AdminUser[] }>('/api/admin/admins'),
        apiRequest<{ sessions: AdminSession[] }>('/api/admin/auth/sessions'),
        apiRequest<{ history: LoginHistoryEntry[] }>('/api/admin/auth/login-history'),
        apiRequest<{ activityLogs: AdminActivityLog[] }>('/api/admin/activity-logs'),
      ]);
      setAdmins(aRes.admins);
      setSessions(sRes.sessions);
      setHistory(hRes.history);
      setActivity(lRes.activityLogs);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to load security records', 'error');
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreateAdmin(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest('/api/admin/admins', {
        method: 'POST',
        body: JSON.stringify({
          name: newName,
          email: newEmail,
          role: newRole,
          twoFactorEnabled: new2FA,
        }),
      });
      onNotify(`Created ${getRoleLabel(newRole)} account for ${newName}.`);
      setCreateOpen(false);
      setNewName('');
      setNewEmail('');
      await load();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Creation failed', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleRevoke(sessionId: string) {
    try {
      await apiRequest(`/api/admin/auth/sessions/${sessionId}`, { method: 'DELETE' });
      onNotify('Session revoked successfully.');
      await load();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not revoke session', 'error');
    }
  }

  async function handleToggle2FA(target: AdminUser) {
    try {
      await apiRequest(`/api/admin/admins/${target.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ twoFactorEnabled: !target.twoFactorEnabled }),
      });
      onNotify(`Updated 2FA setting for ${target.name}.`);
      await load();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Update failed', 'error');
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Admin Accounts &amp; Security
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            RBAC roles, active sessions, unauthorized login monitoring, and immutable activity audit trail.
          </p>
        </div>
        {isSuper && (
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="self-start sm:self-auto min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-teal-700 hover:bg-teal-800 text-white cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Add admin account
          </button>
        )}
      </div>

      <div className="flex items-center p-0.5 rounded-lg bg-slate-200/70 dark:bg-slate-800 max-w-full w-fit overflow-x-auto no-scrollbar">
        {[
          { id: 'admins', label: `Admins (${admins.length})` },
          { id: 'sessions', label: `Sessions (${sessions.length})` },
          { id: 'logins', label: 'Login history' },
          { id: 'activity', label: 'Activity logs' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
            className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer shrink-0 ${
              tab === t.id
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
        {tab === 'admins' && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-left text-slate-500">
                  <th className="px-4 py-3 font-medium">Admin</th>
                  <th className="px-4 py-3 font-medium">Role</th>
                  <th className="px-4 py-3 font-medium">2FA</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium text-right">Last Login</th>
                  {isSuper && <th className="px-4 py-3 font-medium text-right">Manage</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {admins.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900 dark:text-slate-100">{a.name}</div>
                      <div className="font-mono text-[11px] text-slate-500">{a.email}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{getRoleLabel(a.role)}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                      {a.twoFactorEnabled ? 'Enabled' : 'Off'}
                    </td>
                    <td className="px-4 py-3"><StatusText status={a.status} /></td>
                    <td className="px-4 py-3 text-right font-mono text-[11px] text-slate-500">{formatDateTime(a.lastLogin)}</td>
                    {isSuper && (
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleToggle2FA(a)}
                          className="text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
                        >
                          {a.twoFactorEnabled ? 'Disable 2FA' : 'Enable 2FA'}
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'sessions' && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-left text-slate-500">
                  <th className="px-4 py-3 font-medium">Operator</th>
                  <th className="px-4 py-3 font-medium">Device & Browser</th>
                  <th className="px-4 py-3 font-medium">IP · Location</th>
                  <th className="px-4 py-3 font-medium">Last Active</th>
                  <th className="px-4 py-3 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {sessions.map((s) => (
                  <tr key={s.id}>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {s.adminName} {s.isCurrent && <span className="text-[11px] text-teal-700 dark:text-teal-400">(Current)</span>}
                      </div>
                      <div className="text-[11px] text-slate-500">{getRoleLabel(s.role)}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{s.device} · {s.browser}</td>
                    <td className="px-4 py-3 font-mono text-[11px] text-slate-500">{s.ip} · {s.location}</td>
                    <td className="px-4 py-3 font-mono text-[11px] text-slate-500">{formatDateTime(s.lastActiveAt)}</td>
                    <td className="px-4 py-3 text-right">
                      {!s.isCurrent && (isSuper || s.adminId === currentAdmin.id) ? (
                        <button
                          type="button"
                          onClick={() => handleRevoke(s.id)}
                          className="text-xs font-medium text-red-700 dark:text-red-400 hover:underline cursor-pointer"
                        >
                          Revoke
                        </button>
                      ) : (
                        <span className="text-[11px] text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'logins' && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-left text-slate-500">
                  <th className="px-4 py-3 font-medium">Email</th>
                  <th className="px-4 py-3 font-medium">Device & IP</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Note</th>
                  <th className="px-4 py-3 font-medium text-right">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {history.map((h) => (
                  <tr key={h.id}>
                    <td className="px-4 py-3 font-mono text-slate-800 dark:text-slate-200">{h.adminEmail}</td>
                    <td className="px-4 py-3 text-[11px] text-slate-600 dark:text-slate-400">
                      {h.device} · <span className="font-mono">{h.ip}</span> ({h.location})
                    </td>
                    <td className="px-4 py-3"><StatusText status={h.status} /></td>
                    <td className="px-4 py-3 text-[11px] text-slate-500">{h.reason || '—'}</td>
                    <td className="px-4 py-3 text-right font-mono text-[11px] text-slate-500">{formatDateTime(h.timestamp)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'activity' && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-left text-slate-500">
                  <th className="px-4 py-3 font-medium">Admin</th>
                  <th className="px-4 py-3 font-medium">Module · Action</th>
                  <th className="px-4 py-3 font-medium">Target</th>
                  <th className="px-4 py-3 font-medium">Reason / Details</th>
                  <th className="px-4 py-3 font-medium text-right">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {activity.map((l) => (
                  <tr key={l.id}>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900 dark:text-slate-100">{l.adminName}</div>
                      <div className="text-[11px] text-slate-500">{getRoleLabel(l.adminRole)}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                      {l.module} · <span className="font-mono text-[11px]">{l.action}</span>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-slate-500">{l.targetId}</td>
                    <td className="px-4 py-3 text-[11px] text-slate-600 dark:text-slate-400 max-w-xs">
                      {l.reason}
                      {l.details ? <span className="block text-slate-400">{l.details}</span> : null}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-[11px] text-slate-500 whitespace-nowrap">{formatDateTime(l.timestamp)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Dialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Add Admin Account"
        subtitle="Only Super Admin can create operator accounts and assign RBAC roles."
        size="sm"
      >
        <form onSubmit={handleCreateAdmin} className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1">Full name</label>
            <input required value={newName} onChange={(e) => setNewName(e.target.value)} className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Work email</label>
            <input type="email" required value={newEmail} onChange={(e) => setNewEmail(e.target.value)} className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Role</label>
            <select value={newRole} onChange={(e) => setNewRole(e.target.value as AdminRole)} className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900">
              <option value="super_admin">Super Admin</option>
              <option value="finance_admin">Finance Admin</option>
              <option value="game_manager">Game Manager</option>
              <option value="support_admin">Support Admin</option>
              <option value="viewer">Viewer (Read-only)</option>
            </select>
          </div>
          <label className="flex items-center gap-2 text-xs cursor-pointer">
            <input type="checkbox" checked={new2FA} onChange={(e) => setNew2FA(e.target.checked)} />
            Require two-factor authentication (2FA)
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="px-3.5 py-2 text-xs border border-slate-300 dark:border-slate-700 rounded-lg cursor-pointer">Cancel</button>
            <button type="submit" disabled={saving} className="px-4 py-2 text-xs font-semibold bg-teal-700 hover:bg-teal-800 text-white rounded-lg cursor-pointer">
              {saving ? 'Creating...' : 'Create account'}
            </button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}

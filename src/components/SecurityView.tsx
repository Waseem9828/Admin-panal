import React, { useEffect, useState } from 'react';
import { Lock, LogOut, Plus, RefreshCw, Shield, Smartphone, Trash2, Unlock } from 'lucide-react';
import { apiRequest } from '../services/api';
import { formatDateTime } from '../utils/format';
import type { Lang } from '../utils/i18n';
import { Dialog } from './Dialog';

interface SecurityViewProps {
  lang: Lang;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function SecurityView({ onNotify }: SecurityViewProps) {
  const [admins, setAdmins] = useState<any[]>([]);
  const [devices, setDevices] = useState<any[]>([]);
  const [strictLock, setStrictLock] = useState(false);
  const [loading, setLoading] = useState(true);
  const [addModal, setAddModal] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('SUBADMIN');

  async function loadAll() {
    setLoading(true);
    try {
      const [admRes, devRes] = await Promise.all([
        apiRequest<any>('/api/admin/admins').catch(() => ({ data: [] })),
        apiRequest<any>('/api/admin/devices').catch(() => ({ data: [], strictDeviceLock: false })),
      ]);
      setAdmins(Array.isArray(admRes?.data) ? admRes.data : (Array.isArray(admRes?.admins) ? admRes.admins : []));
      setDevices(Array.isArray(devRes?.devices) ? devRes.devices : (Array.isArray(devRes?.data) ? devRes.data : []));
      setStrictLock(Boolean(devRes?.strictDeviceLock));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
    const timer = window.setInterval(loadAll, 20000);
    return () => window.clearInterval(timer);
  }, []);

  async function handleCreateAdmin(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/make-admin', {
        method: 'POST',
        body: JSON.stringify({ username: username.trim(), password, role }),
      });
      onNotify('Admin account created');
      setAddModal(false);
      setUsername('');
      setPassword('');
      loadAll();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to create admin', 'error');
    }
  }

  async function handleRevokeAdmin(a: any) {
    const id = String(a._id || a.id);
    try {
      await apiRequest('/api/admin/revoke-admin', {
        method: 'POST',
        body: JSON.stringify({ userId: id, id }),
      });
      onNotify('Admin revoked');
      loadAll();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Revoke failed', 'error');
    }
  }

  async function handleForceLogout(a: any) {
    const id = String(a._id || a.id);
    try {
      await apiRequest(`/api/admin/management/admins/logout/${id}`, { method: 'POST' });
      onNotify('Admin logged out remotely');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Force logout failed', 'error');
    }
  }

  async function handleToggleStrictLock() {
    try {
      const res = await apiRequest<any>('/api/admin/devices/toggle-lock', {
        method: 'POST',
        body: JSON.stringify({ strictDeviceLock: !strictLock }),
      });
      setStrictLock(Boolean(res?.strictDeviceLock ?? !strictLock));
      onNotify(`Strict Device Lock ${!strictLock ? 'Enabled' : 'Disabled'}`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to toggle strict lock', 'error');
    }
  }

  async function handleDeviceAction(deviceId: string, action: 'approve' | 'toggle-block' | 'set-default' | 'delete') {
    try {
      await apiRequest(`/api/admin/devices/${action}`, {
        method: 'POST',
        body: JSON.stringify({ deviceId }),
      });
      onNotify(`Device ${action} updated`);
      loadAll();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Device action failed', 'error');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-extrabold flex items-center gap-2">
          <Shield className="w-5 h-5 text-teal-700" />
          <span>Admin Staff &amp; Device Security</span>
        </h2>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setAddModal(true)}
            className="h-9 px-3 rounded-lg bg-teal-700 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Sub-Admin</span>
          </button>
          <button
            type="button"
            onClick={loadAll}
            className="h-9 px-3 rounded-lg bg-slate-900 dark:bg-slate-700 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Staff List */}
      <div className="space-y-2">
        <div className="text-xs font-bold uppercase text-slate-500">Staff Accounts</div>
        {admins.map((a) => (
          <div
            key={a._id || a.id}
            className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 text-xs"
          >
            <div>
              <div className="font-extrabold text-sm">{a.adminUsername || a.username || a.name}</div>
              <div className="text-slate-500">Role: {a.role || 'ADMIN'} | Phone: {a.phone || '—'}</div>
            </div>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => handleForceLogout(a)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 font-bold flex items-center gap-1 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Logout</span>
              </button>
              <button
                type="button"
                onClick={() => handleRevokeAdmin(a)}
                className="px-2.5 py-1.5 rounded-lg bg-red-600 text-white font-bold flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Revoke</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Device Lock */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <div className="text-xs font-bold uppercase text-slate-500">Registered Admin Devices</div>
          <button
            type="button"
            onClick={handleToggleStrictLock}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
              strictLock ? 'bg-red-600 text-white' : 'bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200'
            }`}
          >
            {strictLock ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
            <span>Strict Device Lock: {strictLock ? 'ON' : 'OFF'}</span>
          </button>
        </div>

        {devices.map((d) => (
          <div
            key={d._id || d.deviceId}
            className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
          >
            <div className="space-y-1">
              <div className="font-bold flex flex-wrap items-center gap-1.5">
                <Smartphone className="w-4 h-4 text-teal-600" />
                <span className="text-sm font-extrabold">{d.username || 'admin'}</span>
                <span className="text-slate-500">• {d.deviceName || d.deviceId}</span>
                {d.isCurrentDevice && (
                  <span className="px-2 py-0.5 rounded-full bg-teal-100 text-teal-800 text-[10px] font-bold">THIS PHONE</span>
                )}
                {d.isBlocked ? (
                  <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-700 text-[10px] font-bold">BLOCKED</span>
                ) : d.status === 'logged_out' ? (
                  <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">LOGGED OUT (OTHER PHONE)</span>
                ) : d.isOnline ? (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold">● APP OPEN (ONLINE)</span>
                ) : (
                  <span className="px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 text-[10px] font-bold">APP CLOSED / OFFLINE</span>
                )}
              </div>
              <div className="text-slate-500">
                OS: {d.os || '—'} | Browser: {d.browser || '—'} | IP: {d.ip || '—'}
              </div>
              <div className="text-[11px] text-slate-400">
                Last Active: {formatDateTime(d.lastActive)} | Last Login: {formatDateTime(d.lastLogin)}
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {!d.isApproved && (
                <button type="button" onClick={() => handleDeviceAction(d.deviceId, 'approve')} className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold cursor-pointer">
                  Approve
                </button>
              )}
              <button type="button" onClick={() => handleDeviceAction(d.deviceId, 'toggle-block')} className="px-2.5 py-1 rounded-lg bg-amber-600 text-white font-bold cursor-pointer">
                {d.isBlocked ? 'Unblock' : 'Block'}
              </button>
              <button type="button" onClick={() => handleDeviceAction(d.deviceId, 'delete')} className="px-2.5 py-1 rounded-lg bg-red-600 text-white font-bold cursor-pointer">
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      <Dialog open={addModal} onClose={() => setAddModal(false)} title="Create Sub-Admin">
        <form onSubmit={handleCreateAdmin} className="space-y-3">
          <input
            type="text"
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Username or 10-digit mobile"
            className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
          />
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
          >
            <option value="SUBADMIN">SUBADMIN</option>
            <option value="MODERATOR">MODERATOR</option>
            <option value="SUPPORT">SUPPORT</option>
            <option value="EDITOR">EDITOR</option>
            <option value="ADMIN">ADMIN</option>
          </select>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAddModal(false)} className="px-4 py-2 rounded-lg border text-xs font-bold cursor-pointer">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-teal-700 text-white text-xs font-bold cursor-pointer">Create</button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}

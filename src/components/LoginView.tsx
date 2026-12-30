import React, { useState } from 'react';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { apiRequest, getApiBaseUrl, setToken } from '../services/api';
import type { AdminUser } from '../types/admin';
import loginVisual from '../assets/images/ludo_king_adda_banner.jpg';

interface LoginViewProps {
  onSuccess: (admin: AdminUser, siteUrl: string) => void;
}

export function LoginView({ onSuccess }: LoginViewProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest<any>('/api/admin/login', {
        method: 'POST',
        body: JSON.stringify({ username: username.trim(), password }),
      });
      const token = res?.token || res?.data?.token;
      const rawAdmin = res?.admin || res?.user || res?.data?.admin || res?.data?.user;
      if (!token) {
        throw new Error(res?.message || 'Login failed: no token returned.');
      }
      setToken(token);
      const mappedAdmin: AdminUser = {
        id: String(rawAdmin?._id || rawAdmin?.id || 'admin'),
        name: rawAdmin?.name || rawAdmin?.username || rawAdmin?.adminUsername || username.trim() || 'Admin',
        email: rawAdmin?.email || rawAdmin?.username || username.trim(),
        role: 'super_admin',
        status: 'active',
        twoFactorEnabled: false,
        lastLogin: new Date().toISOString(),
        createdAt: rawAdmin?.createdAt || new Date().toISOString(),
      };
      onSuccess(mappedAdmin, getApiBaseUrl());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col lg:grid lg:grid-cols-12 bg-slate-50 dark:bg-slate-950">
      <div className="lg:hidden relative h-44 sm:h-52 w-full overflow-hidden bg-slate-900 shrink-0">
        <img
          src={loginVisual}
          alt="Ludo King Adda Platform"
          className="w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-slate-950/20" />
        <div className="absolute inset-x-0 bottom-0 p-4 text-white">
          <div className="text-xl font-extrabold tracking-tight">Ludo King Adda Admin</div>
          <p className="mt-0.5 text-xs font-semibold text-amber-300">
            Developer: Waseem Akram • Agency: sadafsoft.tech
          </p>
        </div>
      </div>

      <div className="hidden lg:flex lg:col-span-6 relative overflow-hidden bg-slate-900">
        <img
          src={loginVisual}
          alt="Ludo King Adda Platform"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-slate-950/25" />
        <div className="absolute inset-x-0 bottom-0 p-12 text-white">
          <h1 className="text-4xl font-extrabold leading-tight max-w-md [text-wrap:balance]">
            Ludo King Adda Admin Console
          </h1>
          <p className="mt-3 text-base font-semibold text-amber-300 max-w-md">
            Developed by Waseem Akram • Agency: sadafsoft.tech
          </p>
        </div>
      </div>

      <div className="flex-1 lg:col-span-6 flex items-center justify-center p-5 sm:p-10">
        <div className="w-full max-w-md space-y-6">
          <div className="hidden lg:flex items-center gap-2.5 text-teal-700 dark:text-teal-400">
            <ShieldCheck className="w-7 h-7" />
            <span className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
              Ludo King Adda
            </span>
          </div>

          <div>
            <h2 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">
              Admin Sign In
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Enter your Ludo King Adda admin credentials to continue.
            </p>
          </div>

          {error && (
            <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-sm font-bold text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-400 mb-1.5">
                Admin Username / Mobile
              </label>
              <input
                type="text"
                required
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="admin"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-400 mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white text-sm font-extrabold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <span>{loading ? 'Signing in...' : 'Sign In to Admin'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500 dark:text-slate-400">
            Built by <strong className="text-slate-800 dark:text-slate-200">Waseem Akram</strong> • Agency:{' '}
            <a href="https://sadafsoft.tech" target="_blank" rel="noreferrer" className="font-bold text-teal-700 dark:text-teal-400 underline">
              sadafsoft.tech
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

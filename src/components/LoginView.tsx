import React, { useState } from 'react';
import { ArrowRight, KeyRound, ShieldCheck } from 'lucide-react';
import { apiRequest, setToken } from '../services/api';
import type { AdminRole, AdminUser } from '../types/admin';
import { getRoleLabel } from '../utils/format';

interface LoginViewProps {
  onSuccess: (admin: AdminUser) => void;
}

const DEMO_ROLES: { role: AdminRole; email: string; note: string }[] = [
  { role: 'super_admin', email: 'admin@ludoops.in', note: 'Full access' },
  { role: 'finance_admin', email: 'finance@ludoops.in', note: 'Money & withdrawals' },
  { role: 'game_manager', email: 'games@ludoops.in', note: 'Matches only' },
  { role: 'support_admin', email: 'support@ludoops.in', note: 'Players & complaints' },
  { role: 'viewer', email: 'viewer@ludoops.in', note: 'View only' },
];

type Mode = 'login' | '2fa' | 'forgot' | 'reset';

export function LoginView({ onSuccess }: LoginViewProps) {
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('admin@ludoops.in');
  const [password, setPassword] = useState('Admin@1234');
  const [otp, setOtp] = useState('');
  const [challengeId, setChallengeId] = useState('');
  const [otpHint, setOtpHint] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [resetHint, setResetHint] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    try {
      const res = await apiRequest<{
        requiresTwoFactor: boolean;
        token?: string;
        admin?: AdminUser;
        challengeId?: string;
        sandboxOtpHint?: string;
      }>('/api/admin/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      if (res.requiresTwoFactor && res.challengeId) {
        setChallengeId(res.challengeId);
        setOtpHint(res.sandboxOtpHint || '');
        setOtp('');
        setMode('2fa');
      } else if (res.token && res.admin) {
        setToken(res.token);
        onSuccess(res.admin);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setLoading(false);
    }
  }

  async function handleVerify2FA(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest<{ token: string; admin: AdminUser }>('/api/admin/auth/verify-2fa', {
        method: 'POST',
        body: JSON.stringify({ challengeId, code: otp.trim() }),
      });
      setToken(res.token);
      onSuccess(res.admin);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid verification code.');
    } finally {
      setLoading(false);
    }
  }

  async function handleForgot(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    try {
      const res = await apiRequest<{ message: string; resetTokenHint?: string }>(
        '/api/admin/auth/forgot-password',
        {
          method: 'POST',
          body: JSON.stringify({ email }),
        }
      );
      setInfo(res.message);
      setResetHint(res.resetTokenHint || '');
      setMode('reset');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not initiate reset.');
    } finally {
      setLoading(false);
    }
  }

  async function handleReset(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    try {
      const res = await apiRequest<{ message: string }>('/api/admin/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ email, token: resetToken, newPassword }),
      });
      setInfo(res.message);
      setPassword(newPassword);
      setMode('login');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Password reset failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col lg:grid lg:grid-cols-12 bg-slate-50 dark:bg-slate-950">
      {/* Mobile Visual Banner */}
      <div className="lg:hidden relative h-44 sm:h-52 w-full overflow-hidden bg-slate-900 shrink-0">
        <img
          src="/src/assets/images/ludo_login_visual_1798621230182.jpg"
          alt="Minimalist wooden Ludo board on slate stone surface"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-slate-950/20" />
        <div className="absolute inset-x-0 bottom-0 p-5 text-white">
          <div className="text-2xl font-extrabold tracking-tight">LudoOps</div>
          <p className="mt-0.5 text-sm font-medium text-slate-200">
            Simple Ludo Admin Panel
          </p>
        </div>
      </div>

      {/* Desktop Architectural Visual */}
      <div className="hidden lg:flex lg:col-span-6 relative overflow-hidden bg-slate-900">
        <img
          src="/src/assets/images/ludo_login_visual_1798621230182.jpg"
          alt="Minimalist wooden Ludo board on slate stone surface"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-slate-950/25" />
        <div className="absolute inset-x-0 bottom-0 p-12 text-white">
          <h1 className="text-4xl font-extrabold leading-tight max-w-md [text-wrap:balance]">
            Simple Ludo Admin Panel
          </h1>
          <p className="mt-3 text-lg font-medium text-slate-200 max-w-sm">
            Manage players, deposits, withdrawals, and matches easily.
          </p>
        </div>
      </div>

      {/* Right Authentication Panel */}
      <div className="lg:col-span-6 flex-1 flex items-start lg:items-center justify-center px-5 py-6 sm:p-10 pb-safe">
        <div className="w-full max-w-md">
          <div className="mb-6 lg:mb-8">
            <div className="hidden lg:block text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              LudoOps
            </div>
            <p className="lg:mt-1.5 text-sm text-slate-600 dark:text-slate-400">
              {mode === 'login' && 'Sign in with your operator account to continue.'}
              {mode === '2fa' && 'Two-factor verification required for this account.'}
              {mode === 'forgot' && 'Request a password reset token for your admin email.'}
              {mode === 'reset' && 'Enter your reset token and choose a new password.'}
            </p>
          </div>

          {error && (
            <div className="mb-5 px-4 py-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-xs font-medium text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          {info && (
            <div className="mb-5 px-4 py-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 text-xs font-medium text-emerald-700 dark:text-emerald-300">
              {info}
            </div>
          )}

          {mode === 'login' && (
            <>
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-[15px] font-bold text-slate-800 dark:text-slate-200 mb-1.5">
                    Email
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@ludoops.in"
                    className="w-full min-h-[50px] px-4 text-base font-medium rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-[15px] font-bold text-slate-800 dark:text-slate-200">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setError('');
                        setInfo('');
                        setMode('forgot');
                      }}
                      className="text-sm font-semibold text-teal-700 dark:text-teal-400 hover:underline"
                    >
                      Forgot?
                    </button>
                  </div>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full min-h-[50px] px-4 text-base font-medium rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full min-h-[52px] flex items-center justify-center gap-2 px-5 text-base font-extrabold rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white transition-colors cursor-pointer"
                >
                  <span>{loading ? 'Opening...' : 'Login'}</span>
                  <ArrowRight className="w-5 h-5" />
                </button>
              </form>

              <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-3">
                  Quick-fill role accounts (password: <span className="font-mono">Admin@1234</span>)
                </p>
                <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 overflow-hidden">
                  {DEMO_ROLES.map((item) => (
                    <button
                      key={item.role}
                      type="button"
                      onClick={() => {
                        setEmail(item.email);
                        setPassword('Admin@1234');
                      }}
                      className={`w-full min-h-[48px] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-0.5 sm:gap-3 px-3.5 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors cursor-pointer ${
                        email === item.email ? 'bg-teal-50/70 dark:bg-teal-950/30' : ''
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                          {getRoleLabel(item.role)}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {item.note}
                        </div>
                      </div>
                      <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 sm:ml-3 shrink-0">
                        {item.email}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {mode === '2fa' && (
            <form onSubmit={handleVerify2FA} className="space-y-4">
              <div className="flex items-start gap-3 p-3.5 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <ShieldCheck className="w-5 h-5 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5" />
                <div className="text-xs text-slate-600 dark:text-slate-300">
                  Enter the 6-digit authenticator code for <strong className="font-semibold text-slate-900 dark:text-slate-100">{email}</strong>.
                  {otpHint && (
                    <span className="block mt-1 font-mono text-teal-700 dark:text-teal-400">
                      Sandbox code: {otpHint}
                    </span>
                  )}
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Verification code
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder="482910"
                  className="w-full px-3.5 py-2.5 text-center font-mono text-lg tracking-[0.35em] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
                />
              </div>
              <button
                type="submit"
                disabled={loading || otp.length !== 6}
                className="w-full py-2.5 px-4 text-sm font-semibold rounded-lg bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white transition-colors cursor-pointer"
              >
                {loading ? 'Verifying...' : 'Verify and enter console'}
              </button>
              <button
                type="button"
                onClick={() => setMode('login')}
                className="w-full py-2 text-xs text-slate-600 dark:text-slate-400 hover:underline cursor-pointer"
              >
                Back to sign in
              </button>
            </form>
          )}

          {mode === 'forgot' && (
            <form onSubmit={handleForgot} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Registered admin email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 text-sm font-semibold rounded-lg bg-teal-700 hover:bg-teal-800 text-white transition-colors cursor-pointer"
              >
                {loading ? 'Sending...' : 'Send reset token'}
              </button>
              <button
                type="button"
                onClick={() => setMode('login')}
                className="w-full py-2 text-xs text-slate-600 dark:text-slate-400 hover:underline cursor-pointer"
              >
                Back to sign in
              </button>
            </form>
          )}

          {mode === 'reset' && (
            <form onSubmit={handleReset} className="space-y-4">
              <div className="flex items-start gap-2.5 p-3 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
                <KeyRound className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
                <div>
                  Sandbox reset token: <span className="font-mono font-semibold">{resetHint || 'RST-LUDO-2026'}</span>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Reset token
                </label>
                <input
                  type="text"
                  required
                  value={resetToken}
                  onChange={(e) => setResetToken(e.target.value)}
                  placeholder="RST-LUDO-2026"
                  className="w-full px-3.5 py-2.5 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  New password
                </label>
                <input
                  type="password"
                  minLength={8}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 text-sm font-semibold rounded-lg bg-teal-700 hover:bg-teal-800 text-white transition-colors cursor-pointer"
              >
                {loading ? 'Updating...' : 'Reset password'}
              </button>
              <button
                type="button"
                onClick={() => setMode('login')}
                className="w-full py-2 text-xs text-slate-600 dark:text-slate-400 hover:underline cursor-pointer"
              >
                Back to sign in
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

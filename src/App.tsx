import React, { useEffect, useState } from 'react';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  BadgeCheck,
  BarChart3,
  Dices,
  Home,
  LogOut,
  Menu,
  Moon,
  Settings,
  Shield,
  Sun,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { DashboardView } from './components/DashboardView';
import { DepositsView } from './components/DepositsView';
import { KycView } from './components/KycView';
import { LoginView } from './components/LoginView';
import { MatchesView } from './components/MatchesView';
import { ReportsView } from './components/ReportsView';
import { SecurityView } from './components/SecurityView';
import { SettingsView } from './components/SettingsView';
import { ToolsView } from './components/ToolsView';
import { UsersView } from './components/UsersView';
import { WithdrawalsView } from './components/WithdrawalsView';
import { apiRequest, getApiBaseUrl, getDeviceName, getToken, setOnUnauthorized, setToken } from './services/api';
import type { AdminUser, NavModuleId } from './types/admin';
import { navLabels, uiText, type Lang } from './utils/i18n';

const PRIMARY_NAV: { id: NavModuleId; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', icon: Home },
  { id: 'withdrawals', icon: ArrowUpFromLine },
  { id: 'deposits', icon: ArrowDownToLine },
  { id: 'users', icon: Users },
  { id: 'kyc', icon: BadgeCheck },
  { id: 'matches', icon: Dices },
  { id: 'reports', icon: BarChart3 },
  { id: 'security', icon: Shield },
  { id: 'settings', icon: Settings },
  { id: 'tools', icon: Wrench },
];

const MOBILE_BOTTOM_TABS: {
  id: NavModuleId;
  labelEn: string;
  labelHi: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'dashboard', labelEn: 'Home', labelHi: 'होम', icon: Home },
  { id: 'withdrawals', labelEn: 'Withdraw', labelHi: 'निकासी', icon: ArrowUpFromLine },
  { id: 'deposits', labelEn: 'Deposit', labelHi: 'जमा', icon: ArrowDownToLine },
  { id: 'users', labelEn: 'Players', labelHi: 'खिलाड़ी', icon: Users },
  { id: 'matches', labelEn: 'Matches', labelHi: 'मैच', icon: Dices },
];

export default function App() {
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [siteUrl, setSiteUrl] = useState<string>(() => getApiBaseUrl());
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [active, setActive] = useState<NavModuleId>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [lang, setLang] = useState<Lang>(() => (localStorage.getItem('ludoops_lang') === 'hi' ? 'hi' : 'en'));
  const [dark, setDark] = useState<boolean>(() => localStorage.getItem('ludoops_theme') === 'dark');
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem('ludoops_theme', dark ? 'dark' : 'light');
  }, [dark]);

  useEffect(() => {
    localStorage.setItem('ludoops_lang', lang);
  }, [lang]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [active]);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setCheckingAuth(false);
      return;
    }
    apiRequest<any>('/api/admin/verify')
      .then((res) => {
        const raw = res?.data?.admin || res?.admin;
        if (!raw) throw new Error('Invalid session');
        setAdmin({
          id: String(raw._id || raw.id || 'admin'),
          name: raw.name || raw.username || 'Admin',
          email: raw.username || 'admin',
          role: 'super_admin',
          status: 'active',
          twoFactorEnabled: false,
          lastLogin: new Date().toISOString(),
          createdAt: new Date().toISOString(),
        });
        setSiteUrl(getApiBaseUrl());
      })
      .catch(() => setToken(''))
      .finally(() => setCheckingAuth(false));
  }, []);

  function notify(msg: string, type: 'success' | 'error' = 'success') {
    setToast({ msg, type });
    window.setTimeout(() => {
      setToast((prev) => (prev?.msg === msg ? null : prev));
    }, 4500);
  }

  useEffect(() => {
    setOnUnauthorized((msg) => {
      setToken('');
      setAdmin(null);
      setActive('dashboard');
      notify(msg, 'error');
    });
  }, []);

  useEffect(() => {
    if (!admin) return;
    const sendHeartbeat = () => {
      if (document.visibilityState !== 'visible') return;
      apiRequest('/api/admin/devices/heartbeat', {
        method: 'POST',
        body: JSON.stringify({ deviceName: getDeviceName() }),
      }).catch(() => {});
    };
    sendHeartbeat();
    const timer = window.setInterval(sendHeartbeat, 20000);
    document.addEventListener('visibilitychange', sendHeartbeat);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', sendHeartbeat);
    };
  }, [admin]);

  function handleLogout() {
    setToken('');
    setAdmin(null);
    setActive('dashboard');
  }

  if (checkingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 text-base font-semibold text-slate-600 dark:text-slate-300">
        Loading...
      </div>
    );
  }

  if (!admin) {
    return (
      <LoginView
        onSuccess={(loggedIn, url) => {
          setAdmin(loggedIn);
          setSiteUrl(url);
        }}
      />
    );
  }

  const hostLabel = siteUrl.replace(/^https?:\/\//, '');

  return (
    <div className="min-h-screen flex bg-slate-100/80 dark:bg-slate-950 text-slate-900 dark:text-slate-100 overflow-x-hidden">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/55 backdrop-blur-[2px] lg:hidden animate-fade-soft"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-[284px] max-w-[85vw] lg:w-68 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col transition-transform duration-200 ease-out lg:static lg:translate-x-0 shadow-2xl lg:shadow-none ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 shrink-0">
          <div className="min-w-0">
            <div className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 truncate">
              LudoOps
            </div>
            <div className="text-[11px] font-bold text-teal-700 dark:text-teal-400 truncate">
              {hostLabel}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close menu"
            className="lg:hidden min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1.5 overscroll-contain">
          {PRIMARY_NAV.map(({ id, icon: Icon }) => {
            const isActive = active === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setActive(id);
                  setSidebarOpen(false);
                }}
                className={`w-full min-h-[46px] flex items-center gap-3 px-3.5 rounded-xl text-[15px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-teal-700 text-white shadow-sm'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span className="truncate">{navLabels[id][lang]}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 pb-safe border-t border-slate-200 dark:border-slate-800 space-y-2 shrink-0">
          <button
            type="button"
            onClick={handleLogout}
            className="w-full min-h-[46px] flex items-center justify-center gap-2.5 px-4 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 text-red-700 dark:text-red-300 text-[15px] font-bold hover:bg-red-100 dark:hover:bg-red-950/50 transition-colors cursor-pointer"
          >
            <LogOut className="w-5 h-5" />
            <span>{uiText.signOut[lang]}</span>
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-[52px] sm:h-14 px-3 sm:px-6 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0 sticky top-0 z-30">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
              className="lg:hidden min-w-[40px] min-h-[40px] -ml-1.5 flex items-center justify-center rounded-lg text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-base sm:text-xl font-extrabold text-slate-900 dark:text-slate-100 truncate whitespace-nowrap">
              {navLabels[active][lang]}
            </h1>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span className="hidden sm:inline-block px-2.5 py-1 rounded-lg bg-teal-50 dark:bg-teal-950/40 text-teal-800 dark:text-teal-300 text-xs font-bold">
              {hostLabel}
            </span>
            <button
              type="button"
              onClick={() => setLang((prev) => (prev === 'en' ? 'hi' : 'en'))}
              className="min-h-[38px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer whitespace-nowrap"
            >
              {lang === 'en' ? 'हिंदी' : 'English'}
            </button>
            <button
              type="button"
              onClick={() => setDark((d) => !d)}
              aria-label="Switch light or dark theme"
              className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
            >
              {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        <main className="flex-1 p-2.5 sm:p-5 lg:p-7 pb-20 lg:pb-8 max-w-[1280px] w-full mx-auto">
          {active === 'dashboard' && <DashboardView onNavigate={setActive} lang={lang} />}
          {active === 'withdrawals' && <WithdrawalsView role={admin.role} lang={lang} onNotify={notify} />}
          {active === 'deposits' && <DepositsView role={admin.role} lang={lang} onNotify={notify} />}
          {active === 'users' && <UsersView role={admin.role} lang={lang} onNotify={notify} />}
          {active === 'kyc' && <KycView lang={lang} onNotify={notify} />}
          {active === 'matches' && <MatchesView role={admin.role} lang={lang} onNotify={notify} />}
          {active === 'reports' && <ReportsView lang={lang} />}
          {active === 'security' && <SecurityView lang={lang} onNotify={notify} />}
          {active === 'settings' && <SettingsView role={admin.role} lang={lang} onNotify={notify} />}
          {active === 'tools' && <ToolsView lang={lang} onNotify={notify} />}
        </main>
      </div>

      <nav
        aria-label="Mobile menu"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 grid grid-cols-5"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        {MOBILE_BOTTOM_TABS.map(({ id, labelEn, labelHi, icon: Icon }) => {
          const isActive = active === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActive(id)}
              className={`h-14 flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                isActive
                  ? 'text-teal-700 dark:text-teal-400'
                  : 'text-slate-500 dark:text-slate-400 active:bg-slate-100 dark:active:bg-slate-800'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[11px] font-bold">{lang === 'hi' ? labelHi : labelEn}</span>
            </button>
          );
        })}
      </nav>

      {toast && (
        <div
          className={`fixed bottom-20 lg:bottom-6 right-4 z-50 px-4 py-3 rounded-xl shadow-lg text-sm font-bold text-white ${
            toast.type === 'error' ? 'bg-red-600' : 'bg-teal-700'
          }`}
        >
          {toast.msg}
        </div>
      )}
    </div>
  );
}

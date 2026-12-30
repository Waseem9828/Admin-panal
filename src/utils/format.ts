import type { AdminRole } from '../types/admin';

export function formatCurrency(amount: number): string {
  const value = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatCurrencyCompact(amount: number): string {
  const value = Number.isFinite(amount) ? amount : 0;
  if (Math.abs(value) >= 10000000) {
    return `₹${(value / 10000000).toFixed(2)}Cr`;
  }
  if (Math.abs(value) >= 100000) {
    return `₹${(value / 100000).toFixed(2)}L`;
  }
  if (Math.abs(value) >= 1000) {
    return `₹${(value / 1000).toFixed(1)}k`;
  }
  return `₹${value.toFixed(0)}`;
}

export function formatDateTime(iso?: string): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(date);
}

export function formatDateShort(iso?: string): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function getRoleLabel(role: AdminRole, lang: 'en' | 'hi' = 'en'): string {
  const labels: Record<AdminRole, { en: string; hi: string }> = {
    super_admin: { en: 'Super Admin', hi: 'सुपर एडमिन' },
    finance_admin: { en: 'Finance Admin', hi: 'फाइनेंस एडमिन' },
    game_manager: { en: 'Game Manager', hi: 'गेम मैनेजर' },
    support_admin: { en: 'Support Admin', hi: 'सपोर्ट एडमिन' },
    viewer: { en: 'Viewer', hi: 'व्यूअर' },
  };
  return labels[role]?.[lang] ?? role;
}

export function canPerform(role: AdminRole, permission: string): boolean {
  if (role === 'super_admin') return true;
  const matrix: Record<AdminRole, string[]> = {
    super_admin: ['*'],
    finance_admin: [
      'dashboard:read',
      'users:read',
      'deposits:read',
      'deposits:write',
      'withdrawals:read',
      'withdrawals:write',
      'wallets:read',
      'wallets:write',
      'transactions:read',
      'reports:read',
      'matches:read',
      'support:read',
    ],
    game_manager: [
      'dashboard:read',
      'users:read',
      'matches:read',
      'matches:write',
      'leaderboard:read',
      'leaderboard:write',
      'transactions:read',
      'notifications:read',
      'support:read',
    ],
    support_admin: [
      'dashboard:read',
      'users:read',
      'users:write',
      'deposits:read',
      'withdrawals:read',
      'wallets:read',
      'matches:read',
      'support:read',
      'support:write',
      'notifications:read',
      'notifications:write',
    ],
    viewer: [
      'dashboard:read',
      'users:read',
      'deposits:read',
      'withdrawals:read',
      'wallets:read',
      'matches:read',
      'leaderboard:read',
      'transactions:read',
      'reports:read',
      'support:read',
      'notifications:read',
      'settings:read',
    ],
  };
  return matrix[role]?.includes(permission) ?? false;
}

export function exportToCsv(filename: string, headers: string[], rows: (string | number)[][]): void {
  const escapeCell = (cell: string | number) => {
    const str = String(cell ?? '');
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

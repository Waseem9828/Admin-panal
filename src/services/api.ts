const TOKEN_KEY = 'ludoops_admin_token';
const BASE_URL_KEY = 'ludoops_api_base_url';
const DEVICE_ID_KEY = 'ludoops_admin_device_id';

let unauthorizedHandler: ((msg: string) => void) | null = null;
export function setOnUnauthorized(cb: (msg: string) => void): void {
  unauthorizedHandler = cb;
}

export const DEFAULT_TENANT_DOMAINS = [
  { label: 'Ludo King Adda', url: 'https://ludokingadda.com' },
  { label: 'Ludo League', url: 'https://ludoleague.online' },
  { label: 'KKR Players', url: 'https://kkrplayers.com' },
];

export function getToken(): string {
  return localStorage.getItem(TOKEN_KEY) || '';
}

export function setToken(token: string): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export function getApiBaseUrl(): string {
  const saved = (localStorage.getItem(BASE_URL_KEY) || '').trim().replace(/\/+$/, '');
  return saved || 'https://ludokingadda.com';
}

export function setApiBaseUrl(url: string): void {
  const cleaned = url.trim().replace(/\/+$/, '');
  if (cleaned) {
    localStorage.setItem(BASE_URL_KEY, cleaned);
  } else {
    localStorage.removeItem(BASE_URL_KEY);
  }
}

export function getDeviceId(): string {
  let id = localStorage.getItem(DEVICE_ID_KEY) || '';
  if (!id) {
    id = 'cf_admin_' + Math.random().toString(36).slice(2, 10) + '_' + Date.now().toString(36);
    localStorage.setItem(DEVICE_ID_KEY, id);
  }
  return id;
}

export function resolveMediaUrl(pathOrUrl?: string): string {
  if (!pathOrUrl) return '';
  if (pathOrUrl.startsWith('http://') || pathOrUrl.startsWith('https://') || pathOrUrl.startsWith('data:')) {
    return pathOrUrl;
  }
  const base = getApiBaseUrl();
  return `${base}${pathOrUrl.startsWith('/') ? '' : '/'}${pathOrUrl}`;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export function getDeviceName(): string {
  const ua = navigator.userAgent || '';
  const os = /Android/i.test(ua) ? 'Android Phone' : /iPhone|iPad|iPod/i.test(ua) ? 'iPhone/iPad' : /Windows/i.test(ua) ? 'Windows PC' : /Mac/i.test(ua) ? 'Mac' : 'Device';
  const br = /Edg/i.test(ua) ? 'Edge' : /Chrome/i.test(ua) ? 'Chrome' : /Safari/i.test(ua) ? 'Safari' : /Firefox/i.test(ua) ? 'Firefox' : 'Browser';
  return `${os} (${br})`;
}

export async function apiRequest<T = any>(
  path: string,
  options: RequestInit & { idempotencyKey?: string } = {}
): Promise<T> {
  const base = getApiBaseUrl();
  const token = getToken();
  const deviceId = getDeviceId();
  const deviceName = getDeviceName();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'x-device-id': deviceId,
    'x-admin-device-id': deviceId,
    'x-device-name': deviceName,
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (options.idempotencyKey) {
    headers['Idempotency-Key'] = options.idempotencyKey;
  }

  const response = await fetch(`${base}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (response.status === 401 && token && !path.includes('/login')) {
    const msg = data?.message || 'Session expired. Logged out.';
    setToken('');
    if (unauthorizedHandler) unauthorizedHandler(msg);
    throw new ApiError(msg, 401);
  }
  if (!response.ok || (data?.success === false && response.status >= 400)) {
    throw new ApiError(data?.message || data?.error || `Request failed (${response.status})`, response.status);
  }
  return data as T;
}

import { environment } from '../../../environments/environment';

function normalizeBaseUrl(url: string): string {
  return (url || '').trim().replace(/\/+$/, '');
}

export function getApiBaseUrl(): string {
  const fromStorage =
    typeof localStorage !== 'undefined' ? localStorage.getItem('API_BASE') : null;
  const fromWindow = (window as any)?.API_BASE as string | undefined;
  const fromEnv = (environment as any)?.apiBaseUrl as string | undefined;

  const raw =
    (fromStorage && fromStorage.trim()) ||
    (fromWindow && fromWindow.trim()) ||
    (fromEnv && fromEnv.trim()) ||
    '';

  const normalized = normalizeBaseUrl(raw);
  return normalized || 'https://api.proguideturkey.com/api';
}

export function getPublicBaseUrl(apiBaseUrl: string = getApiBaseUrl()): string {
  const normalized = normalizeBaseUrl(apiBaseUrl);
  return normalized.replace(/\/api$/i, '');
}

export function resolvePublicUrl(
  url?: string,
  apiBaseUrl: string = getApiBaseUrl(),
): string {
  if (!url) return '';
  if (/^https?:\/\//i.test(url)) return url;
  const base = getPublicBaseUrl(apiBaseUrl);
  return `${base}${url.startsWith('/') ? '' : '/'}${url}`;
}

